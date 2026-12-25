import { getImage } from "astro:assets";
import photo from "../../public/images/kuri_photo.png";

// 著者の写真を、表示する大きさに合わせて縮小した画像。元の写真の500pxと、それを半分ずつ縮めた
// 250px、125pxから、表示サイズの3倍より大きいものを使う。Chromeは画像を半分ずつ縮めてから
// 表示サイズに合わせるため、この比率なら、元の写真を直接表示したときと見え方が変わらない

/** 直径40pxまでの円に使う。表示サイズに近く、圧縮による色の変化がそのまま見えるため、画質を既定の80より上げる */
export const authorPhoto125 = await getImage({ src: photo, width: 125, height: 125, quality: 90 });

/** 直径80pxまでの円に使う */
export const authorPhoto250 = await getImage({ src: photo, width: 250, height: 250 });

/** 直径160pxまでの円に使う */
export const authorPhoto500 = await getImage({ src: photo, width: 500, height: 500 });
