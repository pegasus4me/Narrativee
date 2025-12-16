"use client";

import React from 'react';
import { Slide } from './slideTypes';
import { useSlidesStore } from '../../../state/slides.store';
import { Add, Delete } from 'clicons-react';

interface SlideNavigationProps {
    slides: Slide[];
    currentIndex: number;
    onSlideSelect: (index: number) => void;
    readOnly?: boolean;
}

export default function SlideNavigation({
    slides,
    currentIndex,
    onSlideSelect,
    readOnly = false
}: SlideNavigationProps) {
    const { addSlide, removeSlide } = useSlidesStore();

    const getSlidePreviewLabel = (slide: Slide) => {
        switch (slide.type) {
            case 'title':
                return slide.title || 'Title Slide';
            case 'chart':
                return slide.chartConfig?.title || slide.title || 'Chart';
            case 'summary':
                return 'Summary';
            case 'two-column':
                return 'Comparison';
            default:
                return slide.title || `Slide ${slide.order + 1}`;
        }
    };

    const getSlideTypeIcon = (type: Slide['type']) => {
        switch (type) {
            case 'title':
                return '📄';
            case 'chart':
                return '📊';
            case 'summary':
                return '📋';
            case 'two-column':
                return '⚖️';
            default:
                return '📝';
        }
    };

    return (
        <div className="w-56 bg-white border-r border-gray-200 flex flex-col">
            {/* Header */}
            <div className="p-3 border-b border-gray-100 flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Slides</span>
                {!readOnly && (
                    <button
                        onClick={() => addSlide('content', currentIndex)}
                        className="p-1.5 text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded transition-colors"
                        title="Add slide"
                    >
                        <Add size={16} />
                    </button>
                )}
            </div>

            {/* Slides List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
                {slides.map((slide, index) => (
                    <div
                        key={slide.id}
                        className={`group relative cursor-pointer rounded-lg border-2 transition-all ${index === currentIndex
                            ? 'border-amber-500 bg-amber-50'
                            : 'border-gray-200 hover:border-gray-300 bg-white'
                            }`}
                        onClick={() => onSlideSelect(index)}
                    >
                        {/* Slide Preview */}
                        <div className="aspect-[16/9] p-2 flex flex-col">
                            {/* Type indicator */}
                            <div className="text-xs text-gray-400 flex items-center gap-1 mb-1">
                                <span>{getSlideTypeIcon(slide.type)}</span>
                                <span className="uppercase tracking-wide">{slide.type}</span>
                            </div>

                            {/* Title preview */}
                            <div className="text-xs font-medium text-gray-700 line-clamp-2 flex-1">
                                {getSlidePreviewLabel(slide)}
                            </div>

                            {/* Slide number */}
                            <div className="text-[10px] text-gray-400 mt-1">
                                {index + 1}
                            </div>
                        </div>

                        {/* Delete button (on hover) */}
                        {!readOnly && slides.length > 1 && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    removeSlide(slide.id);
                                }}
                                className="absolute top-1 right-1 p-1 bg-white rounded shadow opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-all"
                                title="Delete slide"
                            >
                                <Delete size={12} />
                            </button>
                        )}
                    </div>
                ))}
            </div>

            {/* Add Slide at End */}
            {!readOnly && (
                <div className="p-2 border-t border-gray-100">
                    <button
                        onClick={() => addSlide('content')}
                        className="w-full py-2 text-sm text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg border-2 border-dashed border-gray-200 hover:border-amber-300 transition-all flex items-center justify-center gap-2"
                    >
                        <Add size={14} />
                        Add Slide
                    </button>
                </div>
            )}
        </div>
    );
}
