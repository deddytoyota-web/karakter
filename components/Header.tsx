import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="text-center">
      <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400">
        AI Story Weaver
      </h1>
      <p className="mt-3 text-lg text-slate-400">
        Bring your imagination to life! Provide an idea and reference images for your characters, and let AI create keyframes and prompts for your video.
      </p>
    </header>
  );
};

export default Header;