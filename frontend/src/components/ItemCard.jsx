import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, MapPin } from 'lucide-react';

const ItemCard = ({ item, index }) => {
  const navigate = useNavigate();
  const imageUrl = `${process.env.REACT_APP_BACKEND_URL}${item.image_path}`;

  return (
    <div
      onClick={() => navigate(`/items/${item._id}`)}
      className="bg-white rounded-3xl shadow-md hover:shadow-xl transition-all duration-200 hover:-translate-y-2 cursor-pointer overflow-hidden"
      style={{
        animationDelay: `${index * 0.1}s`,
        animation: 'fadeInUp 0.6s ease-out forwards',
        opacity: 0
      }}
      data-testid="item-card"
    >
      <div className="relative h-56 overflow-hidden">
        <img
          src={imageUrl}
          alt={item.title}
          className="w-full h-full object-cover transition-transform duration-200 hover:scale-105"
          data-testid="item-card-image"
        />
        <div className="absolute top-3 right-3">
          <span className="px-4 py-1 bg-sky-500 text-white text-sm font-semibold rounded-full" data-testid="item-card-category">
            {item.category}
          </span>
        </div>
      </div>
      <div className="p-6">
        <h3 
          className="text-xl font-bold text-slate-800 mb-3 line-clamp-1" 
          style={{ fontFamily: 'Fredoka, sans-serif' }}
          data-testid="item-card-title"
        >
          {item.title}
        </h3>
        <p className="text-slate-600 mb-4 line-clamp-2" data-testid="item-card-description">{item.description}</p>
        <div className="space-y-2 text-sm text-slate-500">
          <div className="flex items-center">
            <MapPin className="w-4 h-4 mr-2 text-sky-500" />
            <span data-testid="item-card-location">{item.location}</span>
          </div>
          <div className="flex items-center">
            <Calendar className="w-4 h-4 mr-2 text-sky-500" />
            <span data-testid="item-card-date">{item.found_date}</span>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-slate-100">
          <p className="text-sm text-slate-500">
            ผู้เก็บของได้: <span className="font-semibold text-slate-700" data-testid="item-card-finder">{item.finder_name}</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ItemCard;