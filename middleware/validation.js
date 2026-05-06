const { z } = require('zod');
const ApiError = require('../utils/apiError');

const validate = (schema) => (req, res, next) => {
    const validSchema = schema.hasOwnProperty('body') || schema.hasOwnProperty('query') || schema.hasOwnProperty('params')
        ? schema
        : { body: schema };

    const object = Object.keys(validSchema).reduce((obj, key) => {
        if (req[key]) obj[key] = req[key];
        return obj;
    }, {});

    const result = z.object(validSchema).safeParse(object);

    if (!result.success) {
        const errorMessage = result.error.issues
            .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
            .join(', ');
        return next(new ApiError(400, errorMessage));
    }

    Object.assign(req, result.data);
    return next();
};

module.exports = validate;
