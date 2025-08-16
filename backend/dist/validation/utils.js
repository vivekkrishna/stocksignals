"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ulidArraySchema = exports.ulidSchema = exports.ULID_PATTERN = void 0;
exports.isValidULID = isValidULID;
const joi_1 = __importDefault(require("joi"));
/**
 * ULID validation pattern
 * ULIDs are 26 characters long and use Crockford's Base32 encoding
 */
exports.ULID_PATTERN = /^[0123456789ABCDEFGHJKMNPQRSTVWXYZ]{26}$/;
/**
 * Joi schema for ULID validation
 */
exports.ulidSchema = joi_1.default.string()
    .pattern(exports.ULID_PATTERN)
    .length(26)
    .description('ULID identifier');
/**
 * Validate if a string is a valid ULID
 */
function isValidULID(id) {
    return exports.ULID_PATTERN.test(id);
}
/**
 * Joi schema for arrays of ULIDs
 */
exports.ulidArraySchema = joi_1.default.array().items(exports.ulidSchema);
//# sourceMappingURL=utils.js.map