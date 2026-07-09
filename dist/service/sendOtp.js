"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GenerateOTP = void 0;
const GenerateOTP = async () => {
    return Math.floor(Math.random() * (999999 - 100000 + 1) + 100000);
};
exports.GenerateOTP = GenerateOTP;
