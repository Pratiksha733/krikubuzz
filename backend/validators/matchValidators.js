import { param, query } from 'express-validator';

export const matchBallsValidation = [
  param('id')
    .trim()
    .notEmpty()
    .withMessage('Match ID is required.')
    .isMongoId()
    .withMessage('Invalid match identifier.'),
  query('since')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Query parameter "since" must be a non-negative integer.')
    .toInt(),
];
