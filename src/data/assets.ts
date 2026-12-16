import berita01 from '../assets/images/articles/berita-01.svg';
import berita02 from '../assets/images/articles/berita-02.svg';
import berita03 from '../assets/images/articles/berita-03.svg';
import berita04 from '../assets/images/articles/berita-04.svg';
import kegiatan01 from '../assets/images/articles/kegiatan-01.svg';
import kegiatan02 from '../assets/images/articles/kegiatan-02.svg';
import kegiatan03 from '../assets/images/articles/kegiatan-03.svg';
import kegiatan04 from '../assets/images/articles/kegiatan-04.svg';
import prestasi01 from '../assets/images/articles/prestasi-01.svg';
import prestasi02 from '../assets/images/articles/prestasi-02.svg';
import prestasi03 from '../assets/images/articles/prestasi-03.svg';
import prestasi04 from '../assets/images/articles/prestasi-04.svg';
import cerita01 from '../assets/images/articles/cerita-01.svg';
import cerita02 from '../assets/images/articles/cerita-02.svg';
import cerita03 from '../assets/images/articles/cerita-03.svg';
import opini01 from '../assets/images/articles/opini-01.svg';
import opini02 from '../assets/images/articles/opini-02.svg';
import opini03 from '../assets/images/articles/opini-03.svg';

import inlineInfografisLiterasi from '../assets/images/articles/inline-infografis-literasi.svg';
import inlineDenahFestival from '../assets/images/articles/inline-denah-festival.svg';
import inlineAlurRedaksi from '../assets/images/articles/inline-alur-redaksi.svg';

import mmPhotoKegiatan01 from '../assets/images/multimedia/mm-photo-kegiatan-01.svg';
import mmPhotoKegiatan02 from '../assets/images/multimedia/mm-photo-kegiatan-02.svg';
import mmPhotoPrestasi01 from '../assets/images/multimedia/mm-photo-prestasi-01.svg';
import mmPhotoPrestasi02 from '../assets/images/multimedia/mm-photo-prestasi-02.svg';
import mmPhotoLiputan01 from '../assets/images/multimedia/mm-photo-liputan-01.svg';
import mmPhotoLiputan02 from '../assets/images/multimedia/mm-photo-liputan-02.svg';
import mmPhotoDokumenter01 from '../assets/images/multimedia/mm-photo-dokumenter-01.svg';
import mmPhotoDokumenter02 from '../assets/images/multimedia/mm-photo-dokumenter-02.svg';

import mmVideoKegiatan01 from '../assets/images/multimedia/mm-video-kegiatan-01.svg';
import mmVideoPrestasi01 from '../assets/images/multimedia/mm-video-prestasi-01.svg';
import mmVideoLiputan01 from '../assets/images/multimedia/mm-video-liputan-01.svg';
import mmVideoDokumenter01 from '../assets/images/multimedia/mm-video-dokumenter-01.svg';

import team01 from '../assets/images/team/team-01.svg';
import team02 from '../assets/images/team/team-02.svg';
import team03 from '../assets/images/team/team-03.svg';
import team04 from '../assets/images/team/team-04.svg';
import team05 from '../assets/images/team/team-05.svg';
import team06 from '../assets/images/team/team-06.svg';
import team07 from '../assets/images/team/team-07.svg';
import team08 from '../assets/images/team/team-08.svg';
import team09 from '../assets/images/team/team-09.svg';
import team10 from '../assets/images/team/team-10.svg';

export const ARTICLE_IMAGES = {
  'berita-01': berita01,
  'berita-02': berita02,
  'berita-03': berita03,
  'berita-04': berita04,
  'kegiatan-01': kegiatan01,
  'kegiatan-02': kegiatan02,
  'kegiatan-03': kegiatan03,
  'kegiatan-04': kegiatan04,
  'prestasi-01': prestasi01,
  'prestasi-02': prestasi02,
  'prestasi-03': prestasi03,
  'prestasi-04': prestasi04,
  'cerita-01': cerita01,
  'cerita-02': cerita02,
  'cerita-03': cerita03,
  'opini-01': opini01,
  'opini-02': opini02,
  'opini-03': opini03,
} as const satisfies Record<string, string>;

export const INLINE_ARTICLE_IMAGES = {
  'infografis-literasi': inlineInfografisLiterasi,
  'denah-festival': inlineDenahFestival,
  'alur-redaksi': inlineAlurRedaksi,
} as const satisfies Record<string, string>;

export const MULTIMEDIA_IMAGES = {
  'mm-photo-kegiatan-01': mmPhotoKegiatan01,
  'mm-photo-kegiatan-02': mmPhotoKegiatan02,
  'mm-photo-prestasi-01': mmPhotoPrestasi01,
  'mm-photo-prestasi-02': mmPhotoPrestasi02,
  'mm-photo-liputan-01': mmPhotoLiputan01,
  'mm-photo-liputan-02': mmPhotoLiputan02,
  'mm-photo-dokumenter-01': mmPhotoDokumenter01,
  'mm-photo-dokumenter-02': mmPhotoDokumenter02,
  'mm-video-kegiatan-01': mmVideoKegiatan01,
  'mm-video-prestasi-01': mmVideoPrestasi01,
  'mm-video-liputan-01': mmVideoLiputan01,
  'mm-video-dokumenter-01': mmVideoDokumenter01,
} as const satisfies Record<string, string>;

export const TEAM_IMAGES = {
  'team-01': team01,
  'team-02': team02,
  'team-03': team03,
  'team-04': team04,
  'team-05': team05,
  'team-06': team06,
  'team-07': team07,
  'team-08': team08,
  'team-09': team09,
  'team-10': team10,
} as const satisfies Record<string, string>;

export type ArticleImageKey = keyof typeof ARTICLE_IMAGES;
export type InlineArticleImageKey = keyof typeof INLINE_ARTICLE_IMAGES;
export type MultimediaImageKey = keyof typeof MULTIMEDIA_IMAGES;
export type TeamImageKey = keyof typeof TEAM_IMAGES;

export const DEFAULT_ARTICLE_IMAGE: string = berita01;
export const DEFAULT_MULTIMEDIA_IMAGE: string = mmPhotoKegiatan01;
export const DEFAULT_TEAM_IMAGE: string = team01;
