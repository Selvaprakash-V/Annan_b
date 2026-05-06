const { z } = require('zod');

const registerSchema = {
    body: z.object({
        name: z.string().min(2).max(50),
        email: z.string().email(),
        password: z.string().min(6),
        role: z.enum(['donor', 'volunteer', 'receiver', 'admin', 'biogas']),
        phone: z.string().min(10),
        organizationName: z.string().optional(),
        organizationType: z.string().optional(),
        address: z.object({
            street: z.string(),
            city: z.string(),
            state: z.string(),
            pincode: z.string(),
            coordinates: z.object({
                lat: z.number(),
                lng: z.number()
            }).optional()
        }).optional()
    })
};

const loginSchema = {
    body: z.object({
        email: z.string().email(),
        password: z.string()
    })
};

const updateProfileSchema = {
    body: z.object({
        name: z.string().min(2).max(50).optional(),
        phone: z.string().min(10).optional(),
        organizationName: z.string().optional(),
        address: z.object({
            street: z.string(),
            city: z.string(),
            state: z.string(),
            pincode: z.string()
        }).optional()
    })
};

module.exports = {
    registerSchema,
    loginSchema,
    updateProfileSchema
};
