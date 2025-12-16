"use client";

import React, { useEffect, useCallback } from 'react';
import { useSlidesStore, selectCurrentSlide, selectSlideCount } from '../../../state/slides.store';
import { SlidePresentation, Slide as SlideType } from './slideTypes';
import Slide from './Slide';
import SlideNavigation from './SlideNavigation';
import SlideToolbar from './SlideToolbar';
import { authClient } from '../../../../lib/auth-client';
import { reportApi } from '../../../../lib/apis';

interface SlideEditorProps {
    presentation: SlidePresentation;
    reportId: string;
    readOnly?: boolean;
}

export default function SlideEditor({
    presentation: initialPresentation,
    reportId,
    readOnly = false
}: SlideEditorProps) {
    const { data: session } = authClient.useSession();

    // Store state
    const {
        presentation,
        currentSlideIndex,
        isSaving,
        lastSaved,
        setPresentation,
        setCurrentSlide,
        goToNextSlide,
        goToPreviousSlide,
        updateSlide,
        setIsSaving,
        setLastSaved,
    } = useSlidesStore();

    const currentSlide = useSlidesStore(selectCurrentSlide);
    const slideCount = useSlidesStore(selectSlideCount);

    // Initialize presentation on mount
    useEffect(() => {
        setPresentation(initialPresentation);
    }, [initialPresentation, setPresentation]);

    // Keyboard navigation
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (readOnly) return;

            // Don't capture if user is typing in an input/textarea
            const target = e.target as HTMLElement;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
                return;
            }

            switch (e.key) {
                case 'ArrowRight':
                case 'ArrowDown':
                    e.preventDefault();
                    goToNextSlide();
                    break;
                case 'ArrowLeft':
                case 'ArrowUp':
                    e.preventDefault();
                    goToPreviousSlide();
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [goToNextSlide, goToPreviousSlide, readOnly]);

    // Auto-save functionality
    const savePresentation = useCallback(async () => {
        if (!session?.user || !presentation || readOnly) return;

        // Check if reportId is a valid UUID
        const isValidUUID = (id: string) => {
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            return uuidRegex.test(id);
        };

        if (!isValidUUID(reportId)) return;

        setIsSaving(true);
        try {
            await reportApi.updateReport(reportId, {
                // Store slides as JSON in markdownContent until backend adds slidesContent field
                markdownContent: JSON.stringify({ slides: presentation.slides, format: 'slides' }),
            });
            setLastSaved(new Date());
        } catch (error) {
            console.error('Failed to save presentation:', error);
        } finally {
            setIsSaving(false);
        }
    }, [session?.user, presentation, reportId, readOnly, setIsSaving, setLastSaved]);

    // Debounced auto-save
    useEffect(() => {
        if (!presentation || readOnly) return;

        const timeoutId = setTimeout(() => {
            savePresentation();
        }, 2000);

        return () => clearTimeout(timeoutId);
    }, [presentation, savePresentation, readOnly]);

    // Handle slide content updates
    const handleSlideUpdate = useCallback((slideId: string, updates: Partial<SlideType>) => {
        updateSlide(slideId, updates);
    }, [updateSlide]);

    if (!presentation || !currentSlide) {
        return (
            <div className="h-full flex items-center justify-center">
                <div className="text-gray-500">Loading presentation...</div>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col">
            {/* Toolbar */}
            {!readOnly && (
                <SlideToolbar
                    reportId={reportId}
                    isSaving={isSaving}
                    lastSaved={lastSaved}
                />
            )}

            {/* Main Content */}
            <div className="flex-1 flex overflow-hidden">
                {/* Navigation Sidebar */}


                {/* Slide Canvas - responsive to parent container size */}
                <div className="flex-1 flex items-center justify-center overflow-auto p-4 transition-all duration-300">
                    <div
                        className="w-full h-full max-h-[calc(100vh-10rem)] bg-white rounded-sm"
                        style={{
                            aspectRatio: '16/9',
                            maxWidth: 'min(100%, calc((100vh - 10rem) * 16 / 9))'
                        }}
                    >
                        <Slide
                            slide={currentSlide}
                            onUpdate={handleSlideUpdate}
                            readOnly={readOnly}
                        />
                    </div>
                </div>
            </div>

            {/* Footer Navigation */}
            <div className="flex items-center justify-center gap-4 px-4 border rounded-full mx-auto mb-3 bg-gray-100">
                <button
                    onClick={goToPreviousSlide}
                    disabled={currentSlideIndex === 0}
                    className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    ← 
                </button>

                <span className="text-sm text-gray-500">
                    {currentSlideIndex + 1} / {slideCount}
                </span>

                <button
                    onClick={goToNextSlide}
                    disabled={currentSlideIndex === slideCount - 1}
                    className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                     →
                </button>
            </div>
        </div>
    );
}
