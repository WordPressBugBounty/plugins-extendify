import { create } from 'zustand';

// Written by the image card, which can't import the chat that adds the large-image tip.
// failed: the last upload's error, which a skipped card reports so the agent never guesses at it.
export const useSavedImageStore = create(() => ({ image: null, failed: null }));
