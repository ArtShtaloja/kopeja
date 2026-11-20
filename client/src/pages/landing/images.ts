import aerial640 from '@/assets/landing/aerial-640.webp';
import aerial1096 from '@/assets/landing/aerial-1096.webp';
import barn640 from '@/assets/landing/barn-640.webp';
import barn960 from '@/assets/landing/barn-960.webp';
import barn1448 from '@/assets/landing/barn-1448.webp';
import cowBora from '@/assets/landing/cow-bora.webp';
import flockAvatar from '@/assets/landing/flock-avatar.webp';
import logo360 from '@/assets/landing/logo-360.webp';
import logo720 from '@/assets/landing/logo-720.webp';
import night640 from '@/assets/landing/night-640.webp';
import night1024 from '@/assets/landing/night-1024.webp';

/** One photo with its responsive sources. `width`/`height` are the largest variant (they reserve the space). */
export interface PhotoSource {
  src: string;
  srcSet?: string;
  width: number;
  height: number;
}

/**
 * Landing page photos, resized and converted to WebP in src/assets/landing (the originals are larger).
 * The farm photos are from Farma Imas, Cermjan. Alt texts live in sq.landing.images.
 */
export const PHOTOS = {
  /** Barn interior: background of the hero panel. */
  barn: { src: barn960, srcSet: `${barn640} 640w, ${barn960} 960w, ${barn1448} 1448w`, width: 1448, height: 1086 },
  /** Aerial view of the farm buildings (the source is only 1096 px wide, so no larger variant exists). */
  aerial: { src: aerial1096, srcSet: `${aerial640} 640w, ${aerial1096} 1096w`, width: 1096, height: 652 },
  /** The farm yard at night. */
  night: { src: night1024, srcSet: `${night640} 640w, ${night1024} 1024w`, width: 1024, height: 768 },
  /** Square logo on the warm gold background. */
  logo: { src: logo720, srcSet: `${logo360} 360w, ${logo720} 720w`, width: 720, height: 720 },
  /** Crop of the barn photo: a Simmental cow with ear tags, used as the avatar of the sample cow "Bora". */
  cow: { src: cowBora, width: 240, height: 240 },
  /** Small photo (206 px) of birds on a hillside, only used as the flock avatar. */
  flock: { src: flockAvatar, width: 206, height: 206 },
} satisfies Record<string, PhotoSource>;
