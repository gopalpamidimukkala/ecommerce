import { prismaClient } from "packages/db";


export const UserService = {
    getProfile(userId: string) {
        return prismaClient.user.findUnique({
            where: {
                id: userId
            },
            include: {
                addresses: true
            }
        })
    },

    async updateProfile(userId: string, data: { firstName?: string; lastName?: string; phone?: string }) {
        return prismaClient.user.update({
            where: {
                id: userId
            },
            data: {
                // only update fields if provided
                ...(data.firstName !== undefined ? { firstName: data.firstName } : {}),
                ...(data.lastName  !== undefined ? { lastName:  data.lastName  } : {}),
                ...(data.phone     !== undefined ? { phone:     data.phone     } : {}),
            }
        });
    },

    listAddresses(userId: string) {
        return prismaClient.address.findMany({
            where: { userId },
            orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }]
        })
    },

    async createAddress(
        userId: string,
        input: {
          name: string;
          phone: string;
          line1: string;
          line2?: string;              // accept undefined here
          city: string;
          state: string;
          postalCode: string;
          country?: string;
          isDefault?: boolean;
          type: "BILLING" | "SHIPPING";
        }
      ) {
        // default handling (as before)
        if (input.isDefault) {
          await prismaClient.address.updateMany({
            where: { userId, type: input.type },
            data: { isDefault: false },
          });
        } else {
          const count = await prismaClient.address.count({ where: { userId, type: input.type } });
          if (count === 0) input.isDefault = true;
        }
    
        // 🔧 normalize undefined → null for nullable columns
        const created = await prismaClient.address.create({
          data: {
            userId,
            name: input.name,
            phone: input.phone,
            line1: input.line1,
            line2: input.line2 ?? null,                 // 👈 key change
            city: input.city,
            state: input.state,
            postalCode: input.postalCode,
            country: input.country ?? "IN",
            isDefault: !!input.isDefault,
            type: input.type,
          },
        });
    
        return created;
    },

    async updateAddress(
        userId: string,
        id: string,
        input: Partial<{
          name: string;
          phone: string;
          line1: string;
          line2?: string;              // accept undefined here too
          city: string;
          state: string;
          postalCode: string;
          country?: string;
          isDefault?: boolean;
          type: "BILLING" | "SHIPPING";
        }>
      ) {
        const existing = await prismaClient.address.findUnique({ where: { id } });
        if (!existing || existing.userId !== userId) {
          const err = new Error("NOT_FOUND");
          (err as any).status = 404;
          throw err;
        }
    
        if (input.isDefault === true && input.type) {
          await prismaClient.address.updateMany({
            where: { userId, type: input.type },
            data: { isDefault: false },
          });
        }
    
        const updated = await prismaClient.address.update({
          where: { id },
          data: {
            ...(input.name        !== undefined ? { name:        input.name }        : {}),
            ...(input.phone       !== undefined ? { phone:       input.phone }       : {}),
            ...(input.line1       !== undefined ? { line1:       input.line1 }       : {}),
            ...(input.line2       !== undefined ? { line2:       input.line2 ?? null } : {}), // 👈 normalize
            ...(input.city        !== undefined ? { city:        input.city }        : {}),
            ...(input.state       !== undefined ? { state:       input.state }       : {}),
            ...(input.postalCode  !== undefined ? { postalCode:  input.postalCode }  : {}),
            ...(input.country     !== undefined ? { country:     input.country }     : {}),
            ...(input.isDefault   !== undefined ? { isDefault:   input.isDefault }   : {}),
            ...(input.type        !== undefined ? { type:        input.type }        : {}),
          },
        });
    
        if (existing.isDefault && input.isDefault === false) {
          const another = await prismaClient.address.findFirst({
            where: { userId, type: existing.type, id: { not: id } },
            orderBy: { createdAt: "asc" },
          });
          if (another) {
            await prismaClient.address.update({ where: { id: another.id }, data: { isDefault: true } });
          }
        }
    
        return updated;
    },

    async deleteAddress(userId: string, id: string) {
        const existing = await prismaClient.address.findUnique({ where: { id } });

        if (!existing || existing.userId !== userId) {
            const err = new Error("NOT_FOUND");
            (err as any).status = 404;
            throw err;
        }

        await prismaClient.address.delete({ where: { id } });

        // if we deleted the default, promote another one
        if (existing.isDefault) {
            const another = await prismaClient.address.findFirst({
                where: {
                    userId,
                    type: existing.type
                },
                orderBy: { createdAt: 'asc'}
            });
            if (another) {
                await prismaClient.address.update({
                    where: {
                        id: another.id
                    },
                    data: {
                        isDefault: true
                    }
                })
            }
        }
    }
}