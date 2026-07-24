"""
Google Sheets Database Layer for An Object Tracking Application Utilizing the Emergent Software
Provides MongoDB-like async interface backed by Google Sheets.

Schema:
    Users:         id, email, password_hash, name, phone, role, created_at
    Items:         id, item_type, title, description, category, location,
                   status, user_id, image_path, created_at
    Notifications: id, user_id, title, message, is_read, created_at
    Chats:         id, finder_id, sender, text, created_at
"""
import os
import uuid
import logging
import asyncio
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from threading import Lock

import gspread
from google.oauth2.service_account import Credentials
from cachetools import TTLCache

logger = logging.getLogger(__name__)

SCOPES = [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive",
]

SHEET_SCHEMAS = {
    "Users": [
        "id", "email", "password", "name", "phone", "role", "created_at"
    ],
    "Items": [
        "id", "item_type", "title", "description", "category", "location",
        "status", "user_id", "image_path", "created_at"
    ],
    "Notifications": [
        "id", "user_id", "title", "message", "is_read", "created_at"
    ],
    "Messages": [
        "id", "sender_id", "receiver_id", "text", "created_at"
    ],
}


class SheetsDB:
    """MongoDB-like async interface backed by Google Sheets."""

    def __init__(self, service_account_file: str, sheet_id: str):
        self.sheet_id = sheet_id
        self.service_account_file = service_account_file
        self._client = None
        self._spreadsheet = None
        self._worksheets = {}
        self._write_lock = Lock()
        self._cache = TTLCache(maxsize=20, ttl=3)
        self._cache_lock = Lock()

    def _connect(self):
        if self._client is not None:
            return
        creds = Credentials.from_service_account_file(
            self.service_account_file, scopes=SCOPES
        )
        self._client = gspread.authorize(creds)
        self._spreadsheet = self._client.open_by_key(self.sheet_id)
        for name in SHEET_SCHEMAS:
            try:
                ws = self._spreadsheet.worksheet(name)
            except gspread.WorksheetNotFound:
                ws = self._spreadsheet.add_worksheet(
                    title=name, rows=1000, cols=15
                )
            self._worksheets[name] = ws

    def init_headers(self):
        """Ensure each sheet has correct header row."""
        self._connect()
        for name, cols in SHEET_SCHEMAS.items():
            ws = self._worksheets[name]
            try:
                existing = ws.row_values(1)
            except Exception:
                existing = []
            if existing != cols:
                ws.update("A1", [cols])
                logger.info(f"Headers set for sheet '{name}'")

    def _ws(self, name: str):
        self._connect()
        if name not in self._worksheets:
            try:
                ws = self._spreadsheet.worksheet(name)
            except gspread.WorksheetNotFound:
                ws = self._spreadsheet.add_worksheet(title=name, rows=1000, cols=15)
            self._worksheets[name] = ws
        return self._worksheets[name]

    def _row_to_dict(self, row: List[Any], cols: List[str]) -> Dict[str, Any]:
        d = {}
        for i, c in enumerate(cols):
            val = row[i] if i < len(row) else ""
            if val == "TRUE":
                val = True
            elif val == "FALSE":
                val = False
            d[c] = val
        return d

    def _get_all_rows(self, sheet_name: str) -> List[Dict[str, Any]]:
        """Get all rows from sheet (cached briefly)."""
        cache_key = f"all_{sheet_name}"
        with self._cache_lock:
            if cache_key in self._cache:
                return self._cache[cache_key]
        ws = self._ws(sheet_name)
        cols = SHEET_SCHEMAS.get(sheet_name, [])
        all_values = ws.get_all_values()
        rows = []
        for i, row in enumerate(all_values[1:], start=2):
            if not any(row):
                continue
            doc = self._row_to_dict(row, cols)
            doc["_row_index"] = i
            rows.append(doc)
        with self._cache_lock:
            self._cache[cache_key] = rows
        return rows

    def _invalidate_cache(self, sheet_name: str):
        with self._cache_lock:
            self._cache.pop(f"all_{sheet_name}", None)

    def _dict_to_row(self, doc: Dict[str, Any], cols: List[str]) -> List[str]:
        row = []
        for c in cols:
            val = doc.get(c, "")
            if isinstance(val, bool):
                val = "TRUE" if val else "FALSE"
            elif isinstance(val, datetime):
                val = val.isoformat()
            elif val is None:
                val = ""
            else:
                val = str(val)
            row.append(val)
        return row

    # ========== Public Async API (MongoDB-like) ==========

    async def find_one(self, sheet_name: str,
                       query: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        rows = await asyncio.to_thread(self._get_all_rows, sheet_name)
        for row in rows:
            if all(str(row.get(k, "")) == str(v) for k, v in query.items()):
                return row
        return None

    async def find(self, sheet_name: str,
                   query: Optional[Dict[str, Any]] = None,
                   sort_by: Optional[str] = None,
                   descending: bool = True,
                   limit: int = 0) -> List[Dict[str, Any]]:
        rows = await asyncio.to_thread(self._get_all_rows, sheet_name)
        if query:
            rows = [r for r in rows
                    if all(str(r.get(k, "")) == str(v) for k, v in query.items())]
        if sort_by:
            rows.sort(key=lambda r: r.get(sort_by, ""), reverse=descending)
        if limit > 0:
            rows = rows[:limit]
        return rows

    async def insert_one(self, sheet_name: str, doc: Dict[str, Any]) -> str:
        cols = SHEET_SCHEMAS.get(sheet_name, [])
        if not doc.get("id"):
            doc["id"] = str(uuid.uuid4())
        if not doc.get("created_at"):
            doc["created_at"] = datetime.now(timezone.utc).isoformat()
        row = self._dict_to_row(doc, cols)

        def _do_insert():
            with self._write_lock:
                ws = self._ws(sheet_name)
                ws.append_row(row, value_input_option="RAW")
                self._invalidate_cache(sheet_name)

        await asyncio.to_thread(_do_insert)
        return doc["id"]

    async def update_one(self, sheet_name: str,
                         query: Dict[str, Any],
                         updates: Dict[str, Any]) -> bool:
        cols = SHEET_SCHEMAS.get(sheet_name, [])
        doc = await self.find_one(sheet_name, query)
        if not doc:
            return False
        row_idx = doc["_row_index"]
        for k, v in updates.items():
            doc[k] = v
        new_row = self._dict_to_row(doc, cols)

        def _do_update():
            with self._write_lock:
                ws = self._ws(sheet_name)
                end_col = chr(ord("A") + len(cols) - 1)
                ws.update(f"A{row_idx}:{end_col}{row_idx}",
                          [new_row], value_input_option="RAW")
                self._invalidate_cache(sheet_name)

        await asyncio.to_thread(_do_update)
        return True

    async def delete_one(self, sheet_name: str,
                         query: Dict[str, Any]) -> bool:
        doc = await self.find_one(sheet_name, query)
        if not doc:
            return False
        row_idx = doc["_row_index"]

        def _do_delete():
            with self._write_lock:
                ws = self._ws(sheet_name)
                ws.delete_rows(row_idx)
                self._invalidate_cache(sheet_name)

        await asyncio.to_thread(_do_delete)
        return True

    async def count(self, sheet_name: str,
                    query: Optional[Dict[str, Any]] = None) -> int:
        rows = await self.find(sheet_name, query)
        return len(rows)