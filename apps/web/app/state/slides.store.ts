import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import {
    Slide,
    SlidePresentation,
    SlideType,
    SlideContent,
    createEmptySlide
} from '../workspace/components/slides/slideTypes';

// ==========================================
// Store State Interface
// ==========================================

interface SlidesState {
    // Data
    presentation: SlidePresentation | null;
    currentSlideIndex: number;
    isEditing: boolean;
    isSaving: boolean;
    lastSaved: Date | null;

    // Presentation Actions
    setPresentation: (presentation: SlidePresentation) => void;
    updatePresentationName: (name: string) => void;

    // Navigation Actions
    setCurrentSlide: (index: number) => void;
    goToNextSlide: () => void;
    goToPreviousSlide: () => void;

    // Slide CRUD Actions
    addSlide: (type: SlideType, afterIndex?: number) => void;
    removeSlide: (slideId: string) => void;
    updateSlide: (slideId: string, updates: Partial<Slide>) => void;
    reorderSlides: (fromIndex: number, toIndex: number) => void;
    duplicateSlide: (slideId: string) => void;

    // Content Actions
    updateSlideContent: (slideId: string, content: SlideContent[]) => void;
    updateSlideTitle: (slideId: string, title: string) => void;

    // State Actions
    setIsEditing: (isEditing: boolean) => void;
    setIsSaving: (isSaving: boolean) => void;
    setLastSaved: (date: Date | null) => void;

    // Reset
    reset: () => void;
}

// ==========================================
// Initial State
// ==========================================

const initialState = {
    presentation: null,
    currentSlideIndex: 0,
    isEditing: false,
    isSaving: false,
    lastSaved: null,
};

// ==========================================
// Store Implementation
// ==========================================

export const useSlidesStore = create<SlidesState>()(
    devtools(
        (set, get) => ({
            ...initialState,

            // ========== Presentation Actions ==========

            setPresentation: (presentation) => set({
                presentation,
                currentSlideIndex: 0
            }, false, 'setPresentation'),

            updatePresentationName: (name) => set((state) => ({
                presentation: state.presentation
                    ? { ...state.presentation, name }
                    : null
            }), false, 'updatePresentationName'),

            // ========== Navigation Actions ==========

            setCurrentSlide: (index) => {
                const { presentation } = get();
                if (!presentation) return;

                const maxIndex = presentation.slides.length - 1;
                const clampedIndex = Math.max(0, Math.min(index, maxIndex));
                set({ currentSlideIndex: clampedIndex }, false, 'setCurrentSlide');
            },

            goToNextSlide: () => {
                const { currentSlideIndex, presentation } = get();
                if (!presentation) return;

                if (currentSlideIndex < presentation.slides.length - 1) {
                    set({ currentSlideIndex: currentSlideIndex + 1 }, false, 'goToNextSlide');
                }
            },

            goToPreviousSlide: () => {
                const { currentSlideIndex } = get();
                if (currentSlideIndex > 0) {
                    set({ currentSlideIndex: currentSlideIndex - 1 }, false, 'goToPreviousSlide');
                }
            },

            // ========== Slide CRUD Actions ==========

            addSlide: (type, afterIndex) => set((state) => {
                if (!state.presentation) return state;

                const insertIndex = afterIndex !== undefined
                    ? afterIndex + 1
                    : state.presentation.slides.length;

                const newSlide = createEmptySlide(type, insertIndex);

                // Update order for all slides after insertion point
                const updatedSlides = [
                    ...state.presentation.slides.slice(0, insertIndex),
                    newSlide,
                    ...state.presentation.slides.slice(insertIndex).map(slide => ({
                        ...slide,
                        order: slide.order + 1
                    }))
                ];

                return {
                    presentation: {
                        ...state.presentation,
                        slides: updatedSlides
                    },
                    currentSlideIndex: insertIndex
                };
            }, false, 'addSlide'),

            removeSlide: (slideId) => set((state) => {
                if (!state.presentation || state.presentation.slides.length <= 1) return state;

                const slideIndex = state.presentation.slides.findIndex(s => s.id === slideId);
                if (slideIndex === -1) return state;

                const filteredSlides = state.presentation.slides
                    .filter(s => s.id !== slideId)
                    .map((slide, idx) => ({ ...slide, order: idx }));

                // Adjust current index if needed
                let newIndex = state.currentSlideIndex;
                if (state.currentSlideIndex >= filteredSlides.length) {
                    newIndex = filteredSlides.length - 1;
                } else if (state.currentSlideIndex > slideIndex) {
                    newIndex = state.currentSlideIndex - 1;
                }

                return {
                    presentation: {
                        ...state.presentation,
                        slides: filteredSlides
                    },
                    currentSlideIndex: Math.max(0, newIndex)
                };
            }, false, 'removeSlide'),

            updateSlide: (slideId, updates) => set((state) => {
                if (!state.presentation) return state;

                const updatedSlides = state.presentation.slides.map(slide =>
                    slide.id === slideId ? { ...slide, ...updates } : slide
                );

                return {
                    presentation: {
                        ...state.presentation,
                        slides: updatedSlides
                    }
                };
            }, false, 'updateSlide'),

            reorderSlides: (fromIndex, toIndex) => set((state) => {
                if (!state.presentation) return state;

                const slides = [...state.presentation.slides];
                const [movedSlide] = slides.splice(fromIndex, 1);
                if (!movedSlide) return state;
                slides.splice(toIndex, 0, movedSlide);

                // Update order property
                const reorderedSlides = slides.map((slide, idx) => ({
                    ...slide,
                    order: idx
                }));

                // Update current slide index to follow the moved slide
                let newCurrentIndex = state.currentSlideIndex;
                if (state.currentSlideIndex === fromIndex) {
                    newCurrentIndex = toIndex;
                } else if (fromIndex < state.currentSlideIndex && toIndex >= state.currentSlideIndex) {
                    newCurrentIndex--;
                } else if (fromIndex > state.currentSlideIndex && toIndex <= state.currentSlideIndex) {
                    newCurrentIndex++;
                }

                return {
                    presentation: {
                        ...state.presentation,
                        slides: reorderedSlides
                    },
                    currentSlideIndex: newCurrentIndex
                };
            }, false, 'reorderSlides'),

            duplicateSlide: (slideId) => set((state) => {
                if (!state.presentation) return state;

                const slideIndex = state.presentation.slides.findIndex(s => s.id === slideId);
                if (slideIndex === -1) return state;

                const originalSlide = state.presentation.slides[slideIndex];
                if (!originalSlide) return state;

                const duplicatedSlide: Slide = {
                    id: `slide-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                    type: originalSlide.type,
                    order: slideIndex + 1,
                    title: originalSlide.title ? `${originalSlide.title} (Copy)` : '',
                    subtitle: originalSlide.subtitle,
                    content: originalSlide.content ? [...originalSlide.content] : undefined,
                    chartConfig: originalSlide.chartConfig,
                    leftContent: originalSlide.leftContent,
                    rightContent: originalSlide.rightContent,
                };

                const updatedSlides = [
                    ...state.presentation.slides.slice(0, slideIndex + 1),
                    duplicatedSlide,
                    ...state.presentation.slides.slice(slideIndex + 1).map(slide => ({
                        ...slide,
                        order: slide.order + 1
                    }))
                ];

                return {
                    presentation: {
                        ...state.presentation,
                        slides: updatedSlides
                    },
                    currentSlideIndex: slideIndex + 1
                };
            }, false, 'duplicateSlide'),

            // ========== Content Actions ==========

            updateSlideContent: (slideId, content) => set((state) => {
                if (!state.presentation) return state;

                const updatedSlides = state.presentation.slides.map(slide =>
                    slide.id === slideId ? { ...slide, content } : slide
                );

                return {
                    presentation: {
                        ...state.presentation,
                        slides: updatedSlides
                    }
                };
            
            }, false, 'updateSlideContent'),

            updateSlideTitle: (slideId, title) => set((state) => {
                if (!state.presentation) return state;

                const updatedSlides = state.presentation.slides.map(slide =>
                    slide.id === slideId ? { ...slide, title } : slide
                );

                return {
                    presentation: {
                        ...state.presentation,
                        slides: updatedSlides
                    }
                };
            }, false, 'updateSlideTitle'),

            // ========== State Actions ==========

            setIsEditing: (isEditing) => set({ isEditing }, false, 'setIsEditing'),
            setIsSaving: (isSaving) => set({ isSaving }, false, 'setIsSaving'),
            setLastSaved: (lastSaved) => set({ lastSaved }, false, 'setLastSaved'),

            // ========== Reset ==========

            reset: () => set(initialState, false, 'reset'),
        }),
        { name: 'slides-store' }
    )
);

// ==========================================
// Selectors (for common derived state)
// ==========================================

export const selectCurrentSlide = (state: SlidesState): Slide | null => {
    if (!state.presentation) return null;
    return state.presentation.slides[state.currentSlideIndex] || null;
};

export const selectSlideCount = (state: SlidesState): number => {
    return state.presentation?.slides.length || 0;
};

export const selectIsFirstSlide = (state: SlidesState): boolean => {
    return state.currentSlideIndex === 0;
};

export const selectIsLastSlide = (state: SlidesState): boolean => {
    if (!state.presentation) return true;
    return state.currentSlideIndex === state.presentation.slides.length - 1;
};
