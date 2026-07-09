"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequestEvents = void 0;
const request_service_1 = __importDefault(require("./request.service"));
class RequestEvents {
    _requestService = request_service_1.default;
    sendRequest = (socket, io) => {
        socket.on("sendRequest", (data) => {
            this._requestService.sendRequest(data, socket, io);
        });
    };
}
exports.RequestEvents = RequestEvents;
