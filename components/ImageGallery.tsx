import React, { useState, useEffect } from 'react';
import { GeneratedAsset } from '../App';

interface ImageGalleryProps {
  assets: GeneratedAsset[];
  editingIndex: number | null;
  onSetEditingIndex: (index: number | null) => void;
  regeneratingIndex: number | null;
  onRegenerate: (index: number, newSceneDescription: string) => void;
}

const ImageGallery: React.FC<ImageGalleryProps> = ({ assets, editingIndex, onSetEditingIndex, regeneratingIndex, onRegenerate }) => {
  const [copiedPromptIndex, setCopiedPromptIndex] = useState<number | null>(null);
  const [editedDescription, setEditedDescription] = useState('');

  useEffect(() => {
    if (editingIndex !== null && assets[editingIndex]) {
      setEditedDescription(assets[editingIndex].sceneDescription);
    }
  }, [editingIndex, assets]);

  const handleCopyPrompt = (prompt: string, index: number) => {
    navigator.clipboard.writeText(prompt);
    setCopiedPromptIndex(index);
    setTimeout(() => setCopiedPromptIndex(null), 2000);
  };

  const handleRegenerateClick = (index: number) => {
    if (editedDescription.trim()) {
      onRegenerate(index, editedDescription);
    }
  };
  
  const handleEditClick = (index: number) => {
    onSetEditingIndex(index);
  }

  return (
    <div className="mt-8">
      <h3 className="text-2xl font-bold mb-6 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400">
        Keyframes & Scene Prompts
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {assets.map((asset, index) => {
          const isEditing = editingIndex === index;
          const isRegenerating = regeneratingIndex === index;
          const isAnotherActionInProgress = regeneratingIndex !== null || editingIndex !== null;

          return (
            <div key={index} className="bg-slate-800/70 rounded-xl overflow-hidden shadow-2xl flex flex-col border border-slate-700 transition-opacity duration-300">
              <div className="w-full bg-slate-900 relative">
                <img 
                  src={asset.imageUrl} 
                  alt={`Generated keyframe ${index + 1}`} 
                  className={`w-full h-auto object-contain transition-opacity duration-300 ${isRegenerating ? 'opacity-30' : 'opacity-100'}`}
                />
                {isRegenerating && (
                   <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/60">
                     <svg className="animate-spin h-10 w-10 text-cyan-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                       <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                       <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                     </svg>
                     <p className="mt-2 text-sm text-slate-300">Regenerating...</p>
                   </div>
                )}
              </div>
              <div className="p-4 flex flex-col flex-grow">
                {isEditing ? (
                  <div className="flex flex-col flex-grow">
                     <label htmlFor={`scene-desc-${index}`} className="text-sm font-semibold text-slate-300 mb-2">Edit Scene Description</label>
                     <textarea
                        id={`scene-desc-${index}`}
                        value={editedDescription}
                        onChange={(e) => setEditedDescription(e.target.value)}
                        rows={4}
                        className="w-full bg-slate-700/50 border border-slate-600 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none transition text-sm flex-grow"
                        disabled={isRegenerating}
                     />
                     <div className="mt-4 grid grid-cols-2 gap-2">
                        <button
                            onClick={() => handleRegenerateClick(index)}
                            disabled={isRegenerating || !editedDescription.trim()}
                            className="w-full bg-purple-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-purple-500 transition-colors duration-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isRegenerating ? 'Working...' : 'Save & Regenerate'}
                        </button>
                        <button
                            onClick={() => onSetEditingIndex(null)}
                            disabled={isRegenerating}
                            className="w-full bg-slate-600 text-slate-300 font-semibold py-2 px-4 rounded-md hover:bg-slate-500 transition-colors duration-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                           Cancel
                        </button>
                     </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col flex-grow space-y-4">
                        <div>
                            <div className="flex justify-between items-center mb-1">
                                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Scene Prompt</p>
                                <button
                                    onClick={() => handleCopyPrompt(asset.scenePrompt, index)}
                                    disabled={isAnotherActionInProgress}
                                    className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors"
                                    aria-label="Copy scene prompt"
                                >
                                    {copiedPromptIndex === index ? 'Copied!' : 'Copy'}
                                </button>
                            </div>
                            <p className="text-slate-300 text-sm">
                                {asset.scenePrompt}
                            </p>
                        </div>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                        <button
                            onClick={() => handleEditClick(index)}
                            disabled={isAnotherActionInProgress}
                            className="w-full bg-slate-700 text-slate-300 font-semibold py-2 px-3 rounded-md hover:bg-cyan-600 hover:text-slate-900 transition-colors duration-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Edit Scene
                        </button>
                        <a
                            href={asset.imageUrl}
                            download={`keyframe-${index + 1}.png`}
                            className={`w-full text-center bg-purple-600 text-white font-semibold py-2 px-3 rounded-md hover:bg-purple-500 transition-colors duration-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 ${isAnotherActionInProgress ? 'opacity-50 pointer-events-none' : ''}`}
                        >
                            Download
                        </a>
                    </div>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  );
};

export default ImageGallery;