"use client";

import React, { useState, useCallback } from 'react';
import { Slide as SlideType, SlideContent, ChartConfig } from './slideTypes';
import ChartWrapper from '../editor/chart/ChartWrapper';

interface SlideProps {
    slide: SlideType;
    onUpdate: (slideId: string, updates: Partial<SlideType>) => void;
    readOnly?: boolean;
}

export default function Slide({ slide, onUpdate, readOnly = false }: SlideProps) {

    const handleTitleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        onUpdate(slide.id, { title: e.target.value });
    }, [slide.id, onUpdate]);

    const handleSubtitleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        onUpdate(slide.id, { subtitle: e.target.value });
    }, [slide.id, onUpdate]);

    const handleContentChange = useCallback((index: number, newValue: string) => {
        if (!slide.content) return;
        const updatedContent = slide.content.map((item, i) =>
            i === index ? { ...item, value: newValue } : item
        );
        onUpdate(slide.id, { content: updatedContent });
    }, [slide.id, slide.content, onUpdate]);

    // Minimalist content rendering
    const renderContent = (content: SlideContent, index: number) => {
        switch (content.type) {
            case 'text':
                return (
                    <div
                        key={content.id || index}
                        className={`text-lg font-medium text-gray-600 leading-relaxed ${content.emphasis ? 'font-normal text-gray-800' : ''}`}
                        style={{ fontFamily: 'var(--font-urbanist)' }}
                    >
                        {readOnly ? (
                            <p>{content.value}</p>
                        ) : (
                            <textarea
                                value={content.value}
                                onChange={(e) => handleContentChange(index, e.target.value)}
                                className="w-full bg-transparent outline-none focus:bg-gray-50/50 rounded-lg p-2 -m-2 transition-colors font-light"
                                style={{ fontFamily: 'var(--font-urbanist)' }}
                                rows={Math.max(2, Math.ceil(content.value.length / 80))}
                                placeholder="Enter text..."
                            />
                        )}
                    </div>
                );

            case 'bullet':
                return (
                    <li
                        key={content.id || index}
                        className={`flex items-start gap-4 text-lg font-light text-gray-600 ${content.emphasis ? 'font-normal text-gray-800' : ''}`}
                        style={{ fontFamily: 'var(--font-urbanist)' }}
                    >
                        <span className="w-1.5 h-1.5 mt-2.5 rounded-full bg-gray-300 flex-shrink-0" />
                        {readOnly ? (
                            <span>{content.value}</span>
                        ) : (
                            <input
                                type="text"
                                value={content.value}
                                onChange={(e) => handleContentChange(index, e.target.value)}
                                className="flex-1 bg-transparent outline-none focus:bg-gray-50/50 rounded px-2 -mx-2 transition-colors font-light"
                                style={{ fontFamily: 'var(--font-urbanist)' }}
                                placeholder="Enter bullet point..."
                            />
                        )}
                    </li>
                );

            case 'metric':
                return (
                    <div
                        key={content.id || index}
                        className={`text-center ${content.emphasis ? '' : ''}`}
                    >
                        {readOnly ? (
                            <span
                                className="text-5xl font-extralight text-gray-900 tracking-tight"
                                style={{ fontFamily: 'var(--font-urbanist)' }}
                            >
                                {content.value}
                            </span>
                        ) : (
                            <input
                                type="text"
                                value={content.value}
                                onChange={(e) => handleContentChange(index, e.target.value)}
                                className="text-5xl font-extralight text-gray-900 w-full bg-transparent text-center outline-none focus:bg-gray-50/50 rounded-lg tracking-tight"
                                style={{ fontFamily: 'var(--font-urbanist)' }}
                                placeholder="0"
                            />
                        )}
                    </div>
                );

            case 'quote':
                return (
                    <blockquote
                        key={content.id || index}
                        className="border-l border-gray-200 pl-6 py-2"
                    >
                        {readOnly ? (
                            <p
                                className="text-xl font-light text-gray-500 italic"
                                style={{ fontFamily: 'var(--font-urbanist)' }}
                            >
                                {content.value}
                            </p>
                        ) : (
                            <textarea
                                value={content.value}
                                onChange={(e) => handleContentChange(index, e.target.value)}
                                className="w-full bg-transparent outline-none focus:bg-gray-50/50 rounded-lg font-light italic text-xl text-gray-500"
                                style={{ fontFamily: 'var(--font-urbanist)' }}
                                rows={2}
                                placeholder="Enter quote..."
                            />
                        )}
                    </blockquote>
                );

            default:
                return null;
        }
    };

    // Render based on slide type - Minimalist design
    const renderSlideContent = () => {
        switch (slide.type) {
            case 'title':
                return (
                    <div className="h-full flex flex-col items-center justify-center text-center px-20 py-16 bg-white">
                        {/* Title */}
                        {readOnly ? (
                            <h1
                                className="text-6xl font-extralight text-gray-900 mb-4 tracking-tight leading-tight"
                                style={{ fontFamily: 'var(--font-urbanist)' }}
                            >
                                {slide.title || 'Untitled'}
                            </h1>
                        ) : (
                            <input
                                type="text"
                                value={slide.title || ''}
                                onChange={handleTitleChange}
                                className="text-6xl font-extralight text-gray-900 mb-4 w-full text-center bg-transparent outline-none focus:bg-gray-50/50 rounded-lg tracking-tight leading-tight"
                                style={{ fontFamily: 'var(--font-urbanist)' }}
                                placeholder="Presentation Title"
                            />
                        )}

                        {/* Minimal divider */}
                        <div className="w-12 h-px bg-gray-200 my-6" />

                        {/* Subtitle */}
                        {readOnly ? (
                            slide.subtitle && (
                                <p
                                    className="text-xl font-light text-gray-400 tracking-wide"
                                    style={{ fontFamily: 'var(--font-urbanist)' }}
                                >
                                    {slide.subtitle}
                                </p>
                            )
                        ) : (
                            <input
                                type="text"
                                value={slide.subtitle || ''}
                                onChange={handleSubtitleChange}
                                className="text-xl font-light text-gray-400 w-full text-center bg-transparent outline-none focus:bg-gray-50/50 rounded-lg tracking-wide"
                                style={{ fontFamily: 'var(--font-urbanist)' }}
                                placeholder="Subtitle"
                            />
                        )}

                        {/* Additional content */}
                        {slide.content && slide.content.length > 0 && (
                            <div className="mt-12 space-y-3">
                                {slide.content.map((item, index) => renderContent(item, index))}
                            </div>
                        )}
                    </div>
                );

            case 'content':
                return (
                    <div className="h-full flex flex-col px-20 py-16 bg-white">
                        {/* Title */}
                        {readOnly ? (
                            <h2
                                className="text-4xl font-light text-gray-900 mb-12 tracking-tight"
                                style={{ fontFamily: 'var(--font-urbanist)' }}
                            >
                                {slide.title || 'Title'}
                            </h2>
                        ) : (
                            <input
                                type="text"
                                value={slide.title || ''}
                                onChange={handleTitleChange}
                                className="text-4xl font-light text-gray-900 mb-12 w-full bg-transparent outline-none focus:bg-gray-50/50 rounded-lg tracking-tight"
                                style={{ fontFamily: 'var(--font-urbanist)' }}
                                placeholder="Slide Title"
                            />
                        )}

                        {/* Content */}
                        <div className="flex-1 space-y-5">
                            {slide.content && slide.content.some(c => c.type === 'bullet') ? (
                                <ul className="space-y-4">
                                    {slide.content.map((item, index) => renderContent(item, index))}
                                </ul>
                            ) : (
                                slide.content?.map((item, index) => renderContent(item, index))
                            )}
                        </div>
                    </div>
                );

            case 'chart':
                return (
                    <div className="h-full flex flex-col px-12 py-10 bg-white">
                        {/* Title */}
                        {readOnly ? (
                            <h2
                                className="text-3xl font-light text-gray-900 mb-6 tracking-tight"
                                style={{ fontFamily: 'var(--font-urbanist)' }}
                            >
                                {slide.title || slide.chartConfig?.title || 'Chart'}
                            </h2>
                        ) : (
                            <input
                                type="text"
                                value={slide.title || ''}
                                onChange={handleTitleChange}
                                className="text-3xl font-light text-gray-900 mb-6 w-full bg-transparent outline-none focus:bg-gray-50/50 rounded-lg tracking-tight"
                                style={{ fontFamily: 'var(--font-urbanist)' }}
                                placeholder="Chart Title"
                            />
                        )}

                        {/* Side-by-side: Insights (left) + Chart (right) */}
                        <div className="flex-1 flex gap-8 min-h-0">
                            {/* Left: Key Insights Panel */}
                            <div className="w-[35%] flex flex-col">
                                <div
                                    className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4"
                                    style={{ fontFamily: 'var(--font-urbanist)' }}
                                >
                                    Key Insights
                                </div>

                                {slide.content && slide.content.length > 0 ? (
                                    <div className="flex-1 space-y-4 overflow-y-auto">
                                        {slide.content.map((item, index) => {
                                            if (item.type === 'bullet') {
                                                return (
                                                    <div
                                                        key={item.id || index}
                                                        className="flex items-start gap-3"
                                                    >
                                                        <span className="w-1.5 h-1.5 mt-2 rounded-full bg-gray-400 flex-shrink-0" />
                                                        {readOnly ? (
                                                            <p
                                                                className={`text-base text-gray-700 leading-relaxed ${item.emphasis ? 'font-medium' : 'font-normal'}`}
                                                                style={{ fontFamily: 'var(--font-urbanist)' }}
                                                            >
                                                                {item.value}
                                                            </p>
                                                        ) : (
                                                            <textarea
                                                                value={item.value}
                                                                onChange={(e) => handleContentChange(index, e.target.value)}
                                                                className="flex-1 text-base text-gray-700 bg-transparent outline-none focus:bg-gray-50/50 rounded resize-none leading-relaxed"
                                                                style={{ fontFamily: 'var(--font-urbanist)' }}
                                                                rows={2}
                                                                placeholder="Enter insight..."
                                                            />
                                                        )}
                                                    </div>
                                                );
                                            }
                                            if (item.type === 'metric') {
                                                return (
                                                    <div key={item.id || index} className="py-3 px-4 bg-gray-50 rounded-lg">
                                                        {readOnly ? (
                                                            <span
                                                                className="text-2xl font-light text-gray-900"
                                                                style={{ fontFamily: 'var(--font-urbanist)' }}
                                                            >
                                                                {item.value}
                                                            </span>
                                                        ) : (
                                                            <input
                                                                type="text"
                                                                value={item.value}
                                                                onChange={(e) => handleContentChange(index, e.target.value)}
                                                                className="text-2xl font-light text-gray-900 w-full bg-transparent outline-none"
                                                                style={{ fontFamily: 'var(--font-urbanist)' }}
                                                                placeholder="Metric"
                                                            />
                                                        )}
                                                    </div>
                                                );
                                            }
                                            // Default text
                                            return (
                                                <div key={item.id || index}>
                                                    {readOnly ? (
                                                        <p
                                                            className="text-base text-gray-600 leading-relaxed"
                                                            style={{ fontFamily: 'var(--font-urbanist)' }}
                                                        >
                                                            {item.value}
                                                        </p>
                                                    ) : (
                                                        <textarea
                                                            value={item.value}
                                                            onChange={(e) => handleContentChange(index, e.target.value)}
                                                            className="w-full text-base text-gray-600 bg-transparent outline-none focus:bg-gray-50/50 rounded resize-none leading-relaxed"
                                                            style={{ fontFamily: 'var(--font-urbanist)' }}
                                                            rows={3}
                                                            placeholder="Enter text..."
                                                        />
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div
                                        className="flex-1 flex items-center justify-center text-gray-300 text-sm"
                                        style={{ fontFamily: 'var(--font-urbanist)' }}
                                    >
                                        Add insights about this chart
                                    </div>
                                )}
                            </div>

                            {/* Right: Chart */}
                            <div className="w-[65%] min-h-0">
                                {slide.chartConfig ? (
                                    <ChartWrapper config={slide.chartConfig} />
                                ) : (
                                    <div className="h-full flex items-center justify-center border border-dashed border-gray-200 rounded-lg">
                                        <span
                                            className="text-gray-300 font-light"
                                            style={{ fontFamily: 'var(--font-urbanist)' }}
                                        >
                                            No chart configured
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                );

            case 'summary':
                return (
                    <div className="h-full flex flex-col px-20 py-16 bg-gray-50">
                        {/* Title */}
                        {readOnly ? (
                            <h2
                                className="text-4xl font-light text-gray-900 mb-12 tracking-tight"
                                style={{ fontFamily: 'var(--font-urbanist)' }}
                            >
                                {slide.title || 'Summary'}
                            </h2>
                        ) : (
                            <input
                                type="text"
                                value={slide.title || ''}
                                onChange={handleTitleChange}
                                className="text-4xl font-light text-gray-900 mb-12 w-full bg-transparent outline-none focus:bg-white/50 rounded-lg tracking-tight"
                                style={{ fontFamily: 'var(--font-urbanist)' }}
                                placeholder="Summary"
                            />
                        )}

                        {/* Summary points in grid */}
                        <div className="flex-1 grid grid-cols-2 gap-8">
                            {slide.content?.map((item, index) => (
                                <div
                                    key={item.id || index}
                                    className="bg-white rounded-lg p-8 border border-gray-100"
                                >
                                    {renderContent(item, index)}
                                </div>
                            ))}
                        </div>
                    </div>
                );

            case 'two-column':
                return (
                    <div className="h-full flex flex-col px-20 py-16 bg-white">
                        {/* Title */}
                        {readOnly ? (
                            <h2
                                className="text-4xl font-light text-gray-900 mb-12 text-center tracking-tight"
                                style={{ fontFamily: 'var(--font-urbanist)' }}
                            >
                                {slide.title || 'Comparison'}
                            </h2>
                        ) : (
                            <input
                                type="text"
                                value={slide.title || ''}
                                onChange={handleTitleChange}
                                className="text-4xl font-light text-gray-900 mb-12 w-full text-center bg-transparent outline-none focus:bg-gray-50/50 rounded-lg tracking-tight"
                                style={{ fontFamily: 'var(--font-urbanist)' }}
                                placeholder="Title"
                            />
                        )}

                        {/* Two columns with divider */}
                        <div className="flex-1 flex">
                            {/* Left column */}
                            <div className="flex-1 pr-12 space-y-4">
                                {slide.leftContent?.map((item, index) => renderContent(item, index))}
                            </div>

                            {/* Minimal divider */}
                            <div className="w-px bg-gray-100" />

                            {/* Right column */}
                            <div className="flex-1 pl-12 space-y-4">
                                {slide.rightContent?.map((item, index) => renderContent(item, index))}
                            </div>
                        </div>
                    </div>
                );

            default:
                return (
                    <div
                        className="h-full flex items-center justify-center bg-white text-gray-300 font-light"
                        style={{ fontFamily: 'var(--font-urbanist)' }}
                    >
                        Unknown slide type
                    </div>
                );
        }
    };

    return (
        <div className="h-full w-full overflow-hidden">
            {renderSlideContent()}
        </div>
    );
}
