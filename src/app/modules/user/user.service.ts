
import { Role, STATUS } from './user.model';
import User from './user.model';
import { envVars } from '../../config/env';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

interface IRegisterUser {
  name: string;
  email: string;
  password: string;
  phone?: string;
  photoUrl?: string;
  role?: Role;
  address?: string;
  city?: string;
  country?: string;
  provider?: string;
}

interface ILoginUser {
  email: string;
  password: string;
}

const registerUser = async (payload: IRegisterUser) => {
  const { photoUrl, ...rest } = payload;

  const existingUser = await User.findOne({
    $or: [
      { email: payload.email.toLowerCase() },
      ...(payload.phone ? [{ phone: payload.phone }] : []),
    ],
  });

  if (existingUser) {
    throw new Error('User already exists with this email or phone');
  }

  const hashedPassword = await bcrypt.hash(payload.password, 10);

  const user = await User.create({
    ...rest,
    email: payload.email.toLowerCase(),
    password: hashedPassword,
    avatar: photoUrl ?? null,
  });

  const userObject = user.toObject();
  const { password: _, _id, ...userWithoutPassword } = userObject;

  return userWithoutPassword;
};

const loginUser = async (payload: ILoginUser) => {
  const { email, password } = payload;

  const user = await User.findOne({
    email: email.toLowerCase(),
  }).select('+password');

  if (!user) {
    throw new Error('User not found');
  }

  if (user.status === STATUS.BLOCKED) {
    throw new Error('Your account is blocked');
  }

  const isPasswordMatched = await bcrypt.compare(
    password,
    user.password,
  );

  if (!isPasswordMatched) {
    throw new Error('Invalid password');
  }

  const token = jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      phone: user.phone,
      photoUrl: user.avatar,
      status: user.status,
    },
    envVars.JWT_SECRET,
    {
      expiresIn: '180d',
    },
  );

  const userObject = user.toObject();
  const { password: _, _id, ...userWithoutPassword } = userObject;

  return {
    accessToken: token,
    user: userWithoutPassword,
  };
};

const getAllUsers = async () => {
  return await User.find().select('-password').lean();
};

const getSingleUser = async (id: string) => {
  return await User.findOne({ id }).select('-password').lean();
};

const getCurrentUser = async (id: string) => {
  const user = await User.findOne({ id })
    .select('-password')
    .lean();

  if (!user) {
    throw new Error('User not found');
  }

  return user;
};

const updateUser = async (
  id: string,
  payload: Partial<IRegisterUser>,
) => {
  const { photoUrl, ...rest } = payload;

  const updateData: Record<string, unknown> = {
    ...rest,
  };

  if (photoUrl !== undefined) {
    updateData.avatar = photoUrl;
  }

  if (payload.password) {
    updateData.password = await bcrypt.hash(payload.password, 10);
  }

  if (payload.email) {
    updateData.email = payload.email.toLowerCase();
  }

  const user = await User.findOneAndUpdate(
    { id },
    { $set: updateData },
    {
      new: true,
      runValidators: true,
    },
  )
    .select('-password')
    .lean();

  if (!user) {
    throw new Error('User not found');
  }

  return user;
};

const updatePassword = async (
  id: string,
  oldPassword: string,
  newPassword: string,
) => {
  const user = await User.findOne({ id }).select('+password');

  if (!user) {
    throw new Error('User not found');
  }

  const isMatch = await bcrypt.compare(
    oldPassword,
    user.password,
  );

  if (!isMatch) {
    throw new Error('Old password is incorrect');
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  user.password = hashedPassword;
  await user.save();

  return await User.findOne({ id }).select('-password').lean();
};

const deleteUser = async (id: string) => {
  const user = await User.findOneAndDelete({ id })
    .select('-password')
    .lean();

  if (!user) {
    throw new Error('User not found');
  }

  return user;
};

export const UserService = {
  registerUser,
  deleteUser,
  getAllUsers,
  loginUser,
  getSingleUser,
  updateUser,
  updatePassword,
  getCurrentUser,
};
