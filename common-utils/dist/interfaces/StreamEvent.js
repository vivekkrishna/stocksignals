"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventStatus = exports.EventPriority = void 0;
/**
 * Priority levels for stream events
 */
var EventPriority;
(function (EventPriority) {
    EventPriority[EventPriority["LOW"] = 1] = "LOW";
    EventPriority[EventPriority["MEDIUM"] = 2] = "MEDIUM";
    EventPriority[EventPriority["HIGH"] = 3] = "HIGH";
    EventPriority[EventPriority["CRITICAL"] = 4] = "CRITICAL";
})(EventPriority || (exports.EventPriority = EventPriority = {}));
/**
 * Status of event processing
 */
var EventStatus;
(function (EventStatus) {
    EventStatus["PENDING"] = "pending";
    EventStatus["PROCESSING"] = "processing";
    EventStatus["COMPLETED"] = "completed";
    EventStatus["FAILED"] = "failed";
})(EventStatus || (exports.EventStatus = EventStatus = {}));
//# sourceMappingURL=StreamEvent.js.map