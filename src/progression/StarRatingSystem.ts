import { clamp } from '../utils/math';
import { StarRankTitle, StarRating } from './LevelResult';

export interface StarRatingEvaluation {
  readonly stars: StarRating;
  readonly rankTitle: StarRankTitle;
  readonly summary: string;
}

export function evaluateStarRating(score: number): StarRatingEvaluation {
  const cleanScore = clamp(Math.round(score), 0, 100);
  if (cleanScore >= 90) {
    return {
      stars: 3,
      rankTitle: 'Master of the Forge',
      summary: 'Exemplary scientific precision, disciplined fuel stewardship, and mastery of all forge systems.',
    };
  }
  if (cleanScore >= 70) {
    return {
      stars: 2,
      rankTitle: 'Skilled Artificer',
      summary: 'Solid experimental execution and sound control of the forge and barometric apparatus.',
    };
  }
  return {
    stars: 1,
    rankTitle: 'Apprentice Scientist',
    summary: 'Valid Level 1 survey completed. Further calibration precision and efficiency will raise your rank.',
  };
}
