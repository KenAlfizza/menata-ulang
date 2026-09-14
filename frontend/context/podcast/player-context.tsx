"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
    type ReactNode,
    type RefObject,
} from "react";

import { ExplorePodcastRecord, ExplorePodcastSummary } from "../../types/explore/podcast.ts";

// --- Types & Interfaces ---
import { PlayerTrack, RepeatMode } from "@/types/player.ts";

/**
 * Defines all available state and actions exposed to components via usePlayer().
 * This interface ensures type safety for any component consuming the audio player.
 */
interface PlayerContextValue {
    // State
    audioRef: RefObject<HTMLAudioElement | null>;

    isPlaying: boolean;
    playingTrack: PlayerTrack | null;
    playingTrackTime: number;
    playingTrackDuration: number;

    isPlayingPlaylist: boolean;
    isViewPlaylist: boolean;
    playlistTracks: PlayerTrack[];
    playlistPlayingTrackIndex: number;

    volume: number;
    isMuted: boolean;
    
    isShuffled: boolean;
    repeatMode: RepeatMode;
    
    isActive: boolean;
    isVisible: boolean;
    
    // Actions (State Modifiers)
    buildPlayerTrack: (track: ExplorePodcastRecord | ExplorePodcastSummary) => PlayerTrack;
    
    playTrack: (track: PlayerTrack, autoplay?: boolean) => void;

    playPlaylist: (startIndex?: number) => void;
    setPlaylist: (playlist: PlayerTrack[]) => void;
    addToPlaylist: (newTrack: PlayerTrack) => void;
    addToPlaylistNext: (newTrack: PlayerTrack) => void;
    clearPlaylist: () => void;
    nextPlaylist: () => PlayerTrack | null;
    previousPlaylist: () => PlayerTrack | null;

    togglePlayPause: () => void;
    seek: (time: number) => void;
    setIsSeeking: (seeking: boolean) => void;
    setVolume: (volume: number) => void;
    toggleMute: () => void;
    toggleShuffle: () => void;
    toggleViewPlaylist: () => void;
    cycleRepeatMode: () => void;
    setVisibility: (value: boolean) => void;
    toggleVisibility: () => void;
    closePlayer: () => void;    
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

// --- Provider Component ---

export function PlayerProvider({ children }: { children: ReactNode }) {
    // --- Refs ---
    const audioRef = useRef<HTMLAudioElement>(null);
    const isSeekingRef = useRef(false); // Tracks user interaction to prevent time jumps during drag

    // --- State ---
    
    // Single playing track states
    const [playingTrack, setPlayingTrack] = useState<PlayerTrack | null>(null);
    const [playingTrackTime, setPlayingTrackTime] = useState(0);
    const [playingTrackDuration, setPlayingTrackDuration] = useState(0);

    // Playlist states
    const [isPlayingPlaylist, setIsPlayingPlaylist] = useState(false); // Is the player currently playing playlist
    const [playlistTracks, setPlaylistTracks] = useState<PlayerTrack[]>([]);
    const [playlistPlayingTrackIndex, setPlaylistPlayingTrackIndex] = useState(0);
    
    // Next Up states (TODO)

    // Player states
    const [isActive, setIsActive] = useState(false); // Is the player currently the active view?
    const [isPlaying, setIsPlaying] = useState(false);
    const [volume, setVolumeState] = useState(0.8);
    const [previousVolume, setPreviousVolume] = useState(0.8); // Stores last volume before mute
    const [isMuted, setIsMuted] = useState(false);
    const [isShuffled, setIsShuffled] = useState(false);
    const [repeatMode, setRepeatMode] = useState<RepeatMode>("off");
    const [isVisible, setIsVisible] = useState(true);
    const [isViewPlaylist, setIsViewPlaylist] = useState(false);

    /**
     * Effect: Synchronizes the HTMLAudioElement volume and mute state with React state.
     * Triggers: When volume or isMuted state changes.
     */
    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        audio.volume = isMuted ? 0 : volume;
    }, [volume, isMuted]);

    // --- Helpers ---
    /**
     * Converts a raw PodcastRecord object into a PlayerTrack object.
     * Handles nullish coalescing for optional fields.
     */
    function buildPlayerTrack(podcast: ExplorePodcastRecord | ExplorePodcastSummary): PlayerTrack {
        const id = crypto.randomUUID();
        const slug = podcast.slug ?? "";
        const title = podcast.title ?? "Untitled Podcast";
        const artist = podcast.hostName ?? "Unknown Host";
        const audioUrl = podcast.audioUrl ?? "";
        const imageUrl = podcast.imageUrl || "/logo-icon.svg";
        const duration = podcast.duration ?? 0;

        return {
            id,
            slug,
            title,
            artist,
            src: audioUrl,
            imageUrl,
            duration,
        };
    }

    // --- Core Actions ---

    /**
     * Plays a specific track.
     *
     * Loads the track's src into the audio element
     *
     * @param track - The track to play.
     * @param autoplay - If true (default), starts playback immediately.
     *                   If false, loads the track but leaves it paused.
     */
    const playTrack = useCallback((track: PlayerTrack, autoplay = true) => {
        setPlayingTrack(track);
        setIsActive(true);
        setIsPlayingPlaylist(false);

        const audio = audioRef.current;
        if (!audio) return;

        if (audio.src !== track.src) {
            audio.src = track.src;
            audio.load();
            setPlayingTrackTime(0);
            setPlayingTrackDuration(track.duration ?? 0);
        }

        setIsPlaying(autoplay);
        if (autoplay) {
            audio.play().catch(() => setIsPlaying(false));
        } else {
            audio.pause();
        }
    }, []);

    // --- Playlist Management ---

    /**
     * Replaces the entire playlist of tracks.
     * Does not automatically play the new playlist unless explicitly told to via playPlaylist.
     * Usage: When visiting a playlist page, set the playlist to contain the playlist tracks before playing
     */
    const setPlaylist = useCallback((tracks: PlayerTrack[]) => {
        setPlaylistTracks(tracks);
    }, []);

    /**
     * Starts playing the playlist from a specific index.
     * Defaults to index 0 if not provided. Index is clamped to a valid
     * position within the current playlist.
     */
    const playPlaylist = useCallback((startIndex = 0) => {
        if (playlistTracks.length === 0) return;

        const clampedIndex = Math.min(Math.max(startIndex, 0), playlistTracks.length - 1);
        setPlaylistPlayingTrackIndex(clampedIndex);
        playTrack(playlistTracks[clampedIndex]);
        setIsActive(true);
        setIsPlayingPlaylist(true);

    }, [playlistTracks, playTrack]);

    /**
     * Clears the existing playlist, leaving only the currently active track as the sole entry.
     * Resets the current index to 0 explicitly.
     */
    const clearPlaylist = useCallback(() => {
        if (!playingTrack) return;
        
        // Atomically set tracks to just the current track and force index to 0
        setPlaylistTracks([playingTrack]);
        setPlaylistPlayingTrackIndex(0);
    }, [playingTrack]);

    /**
     * Moves to the next track in the playlist.
     * Behavior:
     * - If shuffled: Picks a random index different from the current one.
     * - If not shuffled: Increments index cyclically.
     * Returns the new track, or null if the playlist is empty.
     */
    const nextPlaylist = useCallback(() => {
        if (playlistTracks.length === 0) return null;

        let nextIndex: number;
        if (isShuffled) {
            nextIndex = Math.floor(Math.random() * playlistTracks.length);
            if (playlistTracks.length > 1) {
                while (nextIndex === playlistPlayingTrackIndex) {
                    nextIndex = Math.floor(Math.random() * playlistTracks.length);
                }
            }
        } else {
            nextIndex = (playlistPlayingTrackIndex + 1) % playlistTracks.length;
        }

        playPlaylist(nextIndex);
        return playlistTracks[nextIndex];
    }, [playlistTracks, isShuffled, playlistPlayingTrackIndex, playPlaylist]);

    /**
     * Moves to the previous track in the playlist.
     * Behavior:
     * - If more than 3 seconds have passed in the current track, restarts it (0:00).
     * - Otherwise, moves to the previous index cyclically.
     * Returns the new track, or null if the playlist is empty or the current
     * track was simply restarted.
     */
    const previousPlaylist = useCallback(() => {
        if (playlistTracks.length === 0) return null;

        const audio = audioRef.current;
        if (audio && audio.currentTime > 3) {
            audio.currentTime = 0;
            setPlayingTrackTime(0);
            return null;
        }

        const newIndex = (playlistPlayingTrackIndex - 1 + playlistTracks.length) % playlistTracks.length;
        playPlaylist(newIndex);

        return playlistTracks[newIndex];
    }, [playlistTracks, playlistPlayingTrackIndex, playPlaylist]);

    /**
     * Handles the 'ended' event of the audio track.
     * Logic based on repeatMode:
     * - "one": Restart the current track.
     * - "all" / "off": Move to the next track (unless it's the last and mode is "off").
     */
    const handleEnded = useCallback(() => {
        if (repeatMode === "one") {
            const audio = audioRef.current;
            if (audio) {
                audio.currentTime = 0;
                audio.play().catch(() => setIsPlaying(false));
            }
            return;
        }
        if (isPlayingPlaylist) {
            const isLastTrack = playlistPlayingTrackIndex === playlistTracks.length - 1;
            if (isLastTrack && repeatMode === "off" && !isShuffled) {
                setIsPlaying(false);
                return;
            }
            nextPlaylist();
            return;
        }

        setIsPlaying(false);
        return;
        
    }, [playlistTracks, isPlayingPlaylist, playlistPlayingTrackIndex, repeatMode, nextPlaylist]);

    // --- Next Up ---
    // -------------- TODO -------------- //

    // --- User Controls ---

    /**
     * Toggles play/pause state.
     * Handles both HTML5 API play() and pause() methods.
     */
    const togglePlayPause = useCallback(() => {
        const audio = audioRef.current;
        if (!audio) return;
        if (isPlaying) {
            audio.pause();
            setIsPlaying(false);
        } else {
            audio.play().catch(() => setIsPlaying(false));
            setIsPlaying(true);
        }
    }, [isPlaying]);

    /**
     * Seeks to a specific timestamp.
     * Updates both React state and the underlying audio element.
     */
    const seek = useCallback((time: number) => {
        setPlayingTrackTime(time);
        if (audioRef.current) audioRef.current.currentTime = time;
    }, []);

    /**
     * Sets the volume level (0.0 to 1.0).
     * Automatically updates the muted state if volume becomes 0.
     */
    const setVolume = useCallback((value: number) => {
        setVolumeState(value);
        setIsMuted(value === 0);
    }, []);

    /**
     * Toggles the mute state.
     * - If currently muted: Restores to the last known non-muted volume.
     * - If currently playing: Saves current volume as the "previous" volume.
     */
    const toggleMute = useCallback(() => {
        setIsMuted((prevMuted) => {
            if (prevMuted) {
                setVolumeState(previousVolume);
                return false;
            }
            setPreviousVolume(volume);
            return true;
        });
    }, [previousVolume, volume]);

    const toggleShuffle = useCallback(() => setIsShuffled((s) => !s), []);

    /**
     * Cycles through repeat modes: off -> all -> one -> off.
     */
    const cycleRepeatMode = useCallback(() => {
        setRepeatMode((prev) => {
            const next = prev === "off" ? "all" : prev === "all" ? "one" : "off";
            return next;
        });
    }, []);

    /**
     * Closes the player completely.
     * Stops audio, clears source, and resets all state variables to defaults.
     */
    const closePlayer = useCallback(() => {
        const audio = audioRef.current;
        if (audio) {
            audio.pause();
            audio.removeAttribute("src");
            audio.load();
        }

        // Player state
        setIsPlaying(false);
        setIsActive(false);
        setIsVisible(true);
        setIsViewPlaylist(false);

        // Single track state
        setPlayingTrack(null);
        setPlayingTrackTime(0);
        setPlayingTrackDuration(0);

        // Playlist state
        setIsPlayingPlaylist(false);
        setPlaylistTracks([]);
        setPlaylistPlayingTrackIndex(0);

        // Next Up state (TODO)
    }, []);

    const setVisibility = useCallback((value: boolean) => {
        setIsVisible(value);
    }, []);

    const toggleVisibility = useCallback(() => setIsVisible((v) => !v), [])
    const toggleViewPlaylist = useCallback(() => setIsViewPlaylist((p) => !p), []);

    // --- Render ---

    return (
        <PlayerContext.Provider
            value={{
                // State
                playlistTracks,
                playingTrack,
                playlistPlayingTrackIndex,
                isActive,
                isPlaying,
                playingTrackTime,
                playingTrackDuration,
                isPlayingPlaylist,
                volume,
                isMuted,
                isShuffled,
                repeatMode,
                audioRef,
                isVisible,
                isViewPlaylist,

                // Actions
                buildPlayerTrack,
                
                playTrack,
                
                setPlaylist,
                playPlaylist,
                addToPlaylist: (newTrack: PlayerTrack) => {
                    setPlaylistTracks((prev) => [...prev, newTrack]);
                },
                addToPlaylistNext: (newTrack: PlayerTrack) => {
                    setPlaylistTracks((prev) => {
                        const insertAt = playlistPlayingTrackIndex + 1;
                        const next = [...prev];
                        next.splice(insertAt, 0, newTrack);
                        return next;
                    });
                },
                clearPlaylist,
                nextPlaylist,
                previousPlaylist,

                togglePlayPause,
                seek,
                setIsSeeking: (seeking: boolean) => {
                    isSeekingRef.current = seeking;
                },
                setVolume,
                toggleMute,
                toggleShuffle,
                toggleViewPlaylist,
                cycleRepeatMode,
                setVisibility,
                toggleVisibility,
                closePlayer,
                
            }}
        >
            {children}
            <audio
                ref={audioRef}
                // Only update React state during natural playback, not while user is seeking
                onTimeUpdate={(e) => {
                    if (!isSeekingRef.current) setPlayingTrackTime(e.currentTarget.currentTime);
                }}
                onLoadedMetadata={(e) => setPlayingTrackDuration(e.currentTarget.duration)}
                onEnded={handleEnded}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
            />
        </PlayerContext.Provider>
    );
}

export function usePlayer() {
    const ctx = useContext(PlayerContext);
    if (!ctx) {
        throw new Error("usePlayer must be used within a PlayerProvider");
    }
    return ctx;
}