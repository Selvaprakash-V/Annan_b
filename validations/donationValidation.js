const { z } = require('zod');

const createDonationSchema = {
    body: z.object({
        title: z.string().min(5).max(100),
        description: z.string().min(10),
        category: z.enum(['veg', 'non-veg']),
        quantity: z.object({
            value: z.coerce.number().positive(),
            unit: z.enum(['people', 'kg'])
        }),
        preparedTime: z.string().refine((val) => !isNaN(Date.parse(val)), {
            message: "Invalid date format for preparedTime",
        }),
        expiryWindow: z.coerce.number().positive(),
        pickupAddress: z.object({
            street: z.string(),
            city: z.string(),
            state: z.string(),
            pincode: z.string(),
            liveLocation: z.object({
                type: z.literal('Point').default('Point'),
                coordinates: z.array(z.coerce.number()).length(2)
            }).optional()
        })
    })
};

const updateDonationSchema = {
    params: z.object({
        id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid donation ID')
    }),
    body: z.object({
        status: z.enum(['posted', 'accepted', 'picked_up', 'delivered', 'verified', 'expired', 'cancelled']),
        cancellationReason: z.string().optional()
    }).optional()
};

module.exports = {
    createDonationSchema,
    updateDonationSchema
};
