import React, { useState } from 'react';
import MovieCard from './MovieCard';

const Carousel = ({ items = [] }) => {
  const [index, setIndex] = useState(0);

  const handlePrev = () => {
    setIndex((prevIndex) => (prevIndex === 0 ? items.length - 1 : prevIndex - 1));
  };

  const handleNext = () => {
    setIndex((prevIndex) => (prevIndex === items.length - 1 ? 0 : prevIndex + 1));
  };

  if (!items || items.length === 0) {
    return <div className="carousel">No movies available</div>;
  }

  return (
    <div className="carousel">
      <button className="carousel-btn carousel-btn-prev" onClick={handlePrev}>
        ‹
      </button>
      <div className="carousel-content">
        <MovieCard movie={items[index]} />
      </div>
      <button className="carousel-btn carousel-btn-next" onClick={handleNext}>
        ›
      </button>
    </div>
  );
};

export default Carousel;
