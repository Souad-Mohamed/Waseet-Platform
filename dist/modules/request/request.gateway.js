"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequestGateway = void 0;
const request_events_1 = require("./request.events");
class RequestGateway {
    requestEvents = new request_events_1.RequestEvents();
    register = (socket, io) => {
        this.requestEvents.sendRequest(socket, io);
    };
}
exports.RequestGateway = RequestGateway;
