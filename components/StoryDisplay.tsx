
import React from 'react';

interface StoryDisplayProps {
  title: string;
  story: string;
}

const StoryDisplay: React.FC<StoryDisplayProps> = ({ title, story }) => {
  return (
    <div className="prose prose-invert max-w-none prose-p:text-slate-300 prose-headings:text-transparent prose-headings:bg-clip-text prose-headings:bg-gradient-to-r prose-headings:from-purple-400 prose-headings:to-cyan-400">
      <h2 className="text-3xl font-bold">{title}</h2>
      {story.split('\n').map((paragraph, index) => (
        <p key={index} className="text-lg leading-relaxed my-4">
          {paragraph}
        </p>
      ))}
    </div>
  );
};

export default StoryDisplay;
