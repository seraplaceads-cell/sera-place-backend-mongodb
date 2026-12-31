
import { Hero, type IHero } from './hero.model';

const createHero = async (payload: Partial<IHero>) => {
  const result = await Hero.create(payload);
  return result;
};

const getAllHeroes = async (isShowing?: string) => {
  const filter: Record<string, unknown> = {};

  if (isShowing === 'true') {
    filter.$or = [
      { 'offer.isShowing': true },
      { 'banner.isShowing': true },
    ];
  }

  if (isShowing === 'false') {
    filter.$and = [
      { 'offer.isShowing': false },
      { 'banner.isShowing': false },
    ];
  }

  const result = await Hero.find(filter).sort({ createdAt: -1 });

  return result;
};

const getHeroById = async (id: string) => {
  const result = await Hero.findOne({ id });
  return result;
};

const updateHero = async (id: string, payload: Partial<IHero>) => {
  const result = await Hero.findOneAndUpdate(
    { id },
    { $set: payload },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!result) {
    throw new Error('Hero not found');
  }

  return result;
};

const deleteHero = async (id: string) => {
  const result = await Hero.findOneAndDelete({ id });

  if (!result) {
    throw new Error('Hero not found');
  }

  return result;
};

export const HeroService = {
  createHero,
  getAllHeroes,
  getHeroById,
  updateHero,
  deleteHero,
};
