"use client";

import React, { useState } from 'react';
import { useSlidesStore, selectCurrentSlide } from '../../../state/slides.store';
import { SlideType } from './slideTypes';
import { BarChart, Download, Sparkles } from 'clicons-react';
import { MdSlideshow, MdFormatBold, MdFormatItalic, MdFormatListBulleted, MdSave } from 'react-icons/md';

interface SlideToolbarProps {
    reportId: string;
    isSaving: boolean;
    lastSaved: Date | null;
}

export default function SlideToolbar({ reportId, isSaving, lastSaved }: SlideToolbarProps) {
    const [showTypeMenu, setShowTypeMenu] = useState(false);

    const {
        presentation,
        updateSlide,
    } = useSlidesStore();

    const currentSlide = useSlidesStore(selectCurrentSlide);

    const handleChangeSlideType = (newType: SlideType) => {
        if (!currentSlide) return;
        updateSlide(currentSlide.id, { type: newType });
        setShowTypeMenu(false);
    };

    const handleExportPDF = () => {
        // Use browser print dialog for PDF export
        window.print();
    };

    const handlePresentationMode = () => {
        // Request fullscreen for presentation mode
        const element = document.documentElement;
        if (element.requestFullscreen) {
            element.requestFullscreen();
        }
    };

    const slideTypes: { type: SlideType; label: string; icon: string }[] = [
        { type: 'title', label: 'Title Slide', icon: '📄' },
        { type: 'content', label: 'Content', icon: '📝' },
        { type: 'chart', label: 'Chart', icon: '📊' },
        { type: 'summary', label: 'Summary', icon: '📋' },
        { type: 'two-column', label: 'Two Column', icon: '⚖️' },
    ];

    return (
        <div className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-4">
            {/* Left: Presentation Name */}
            <div className="flex items-center gap-4">
                <input
                    type="text"
                    value={presentation?.name || 'Untitled Presentation'}
                    onChange={(e) => {
                        if (presentation) {
                            useSlidesStore.getState().updatePresentationName(e.target.value);
                        }
                    }}
                    className="text-lg font-semibold text-gray-800 bg-transparent outline-none focus:bg-gray-50 rounded px-2 py-1 -ml-2"
                />

                {/* Save status */}
                <div className="text-xs text-gray-400 flex items-center gap-1">
                    {isSaving ? (
                        <>
                            <MdSave size={12} className="animate-pulse" />
                            <span>Saving...</span>
                        </>
                    ) : lastSaved ? (
                        <>
                            <MdSave size={12} />
                            <span>Saved {lastSaved.toLocaleTimeString()}</span>
                        </>
                    ) : null}
                </div>
            </div>

            {/* Center: Slide Type & Formatting */}
            <div className="flex items-center gap-2">
                {/* Slide Type Selector */}
                <div className="relative">
                    <button
                        onClick={() => setShowTypeMenu(!showTypeMenu)}
                        className="px-3 py-1.5 text-sm text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg flex items-center gap-2 transition-colors"
                    >
                        <span>{slideTypes.find(s => s.type === currentSlide?.type)?.icon || '📝'}</span>
                        <span>{slideTypes.find(s => s.type === currentSlide?.type)?.label || 'Content'}</span>
                        <span className="text-gray-400">▼</span>
                    </button>

                    {showTypeMenu && (
                        <div className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50 min-w-[160px]">
                            {slideTypes.map((item) => (
                                <button
                                    key={item.type}
                                    onClick={() => handleChangeSlideType(item.type)}
                                    className={`w-full px-3 py-2 text-sm text-left hover:bg-gray-50 flex items-center gap-2 ${currentSlide?.type === item.type ? 'bg-amber-50 text-amber-700' : 'text-gray-700'
                                        }`}
                                >
                                    <span>{item.icon}</span>
                                    <span>{item.label}</span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Divider */}
                <div className="w-px h-6 bg-gray-200 mx-2" />

                {/* Text Formatting */}
                <div className="flex items-center gap-1">
                    <button
                        className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded transition-colors"
                        title="Bold"
                    >
                        <MdFormatBold size={16} />
                    </button>
                    <button
                        className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded transition-colors"
                        title="Italic"
                    >
                        <MdFormatItalic size={16} />
                    </button>
                    <button
                        className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded transition-colors"
                        title="Add List"
                    >
                        <MdFormatListBulleted size={16} />
                    </button>
                    <button
                        className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded transition-colors"
                        title="Add Chart"
                    >
                        <BarChart size={16} />
                    </button>
                </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2">
                <button
                    className="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-2 transition-colors"
                    title="AI Assistant"
                >
                    <Sparkles size={16} />
                    <span className="hidden md:inline">Ask AI</span>
                </button>

                <button
                    onClick={handleExportPDF}
                    className="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-2 transition-colors"
                    title="Export PDF"
                >
                    <Download size={16} />
                    <span className="hidden md:inline">Export</span>
                </button>

                <button
                    onClick={handlePresentationMode}
                    className="px-4 py-1.5 text-sm font-medium text-white bg-amber-500 hover:bg-amber-600 rounded-lg flex items-center gap-2 transition-colors"
                    title="Present"
                >
                    <MdSlideshow size={18} />
                    <span>Present</span>
                </button>
            </div>
        </div>
    );
}
