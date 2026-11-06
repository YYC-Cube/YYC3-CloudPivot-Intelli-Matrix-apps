/**
 * @file: subsonic-library.d.mts
 * @description: subsonic-library.mjs 类型声明 —— tsc 对 .mjs 导入的声明补齐（运行时由 Node 直载）
 */
export declare const SUBSONIC_VERSION: string;
export declare function encodeId(prefix: string, relPath: string): string;
export declare function decodeId(id: string): string | null;
export declare function parseId3Tags(buf: Buffer | Uint8Array): { title: string | null; artist: string | null; album: string | null } | null;
export declare function parseFileName(fileName: string): { artist: string; title: string };
export interface TrackMeta { title: string; artist: string; album: string; rel: string; ext: string; size: number }
export interface LibraryTrack { id: string; title: string; artist: string; artistId: string; album: string; albumId: string; path: string; suffix: string; contentType: string; size: number }
export interface LibraryArtist { id: string; name: string; albumCount: number; songCount: number }
export interface LibraryAlbum { id: string; title: string; artist: string; artistId: string; songCount: number }
export interface Library { artists: LibraryArtist[]; albums: LibraryAlbum[]; tracks: LibraryTrack[] }
export interface SearchHit { artists: LibraryArtist[]; albums: LibraryAlbum[]; songs: LibraryTrack[] }
export declare function buildLibrary(roots: string[]): Promise<Library>;
export declare function searchLibrary(library: Library, query: string, limit?: number): SearchHit;
export interface SubsonicEnvelope {
  "subsonic-response": {
    status: "ok" | "failed";
    version: string;
    error?: { code: number; message: string };
    [key: string]: unknown;
  };
}
export declare function okResponse(data?: Record<string, unknown>): SubsonicEnvelope;
export declare function errorResponse(code: number, message?: string): SubsonicEnvelope;
export declare const SUBSONIC_ERRORS: { GENERIC: number; MISSING_PARAM: number; BAD_CREDENTIALS: number; NOT_FOUND: number };
