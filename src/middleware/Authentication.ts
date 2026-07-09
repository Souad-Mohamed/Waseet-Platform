import { NextFunction, Request, Response } from "express";
import AppError from "../utils/classError";
import {
  decodedTokenAndFetchUser,
  GetSignature,
  TokenType,
} from "../utils/token";

export const Authentication = (tokentype: TokenType = TokenType.access) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const { authorization } = req.headers;

    const [prefix, token] = authorization?.split(" ") || [];

    if (!prefix || !token) {
      throw new AppError("token not exist", 400);
    }

    const signature = await GetSignature(tokentype, prefix);
    if (!signature) {
      throw new AppError("Invalid signature", 400);
    }

    const decoded = await decodedTokenAndFetchUser(token, signature);
    if (!decoded) {
      throw new AppError("Invalid token decoded", 400);
    }
   //  req.user = decoded?.user;
    req.decoded = decoded?.decoded;
    return next();
  };
};
