import { UserSettingsModel, UserSettings } from '../schemas/user-settings.schema';

export class UserSettingsService {
  async getSettings(email: string): Promise<any> {
    const settings = await UserSettingsModel.findOne({ userEmail: email });
    if (!settings) {
      throw new Error('User settings not found');
    }
    return settings.toObject();
  }

  async updateSettings(email: string, data: { nickname?: string; workStatus?: string; pricingModes?: any }): Promise<any> {
    const updateData: any = {
      updatedAt: new Date()
    };

    if (data.nickname !== undefined) {
      updateData.nickname = data.nickname;
    }
    if (data.workStatus !== undefined) {
      updateData.workStatus = data.workStatus;
    }
    if (data.pricingModes !== undefined) {
      updateData.pricingModes = data.pricingModes;
    }

    const settings = await UserSettingsModel.findOneAndUpdate(
      { userEmail: email },
      updateData,
      { new: true, upsert: true }
    );

    const obj = settings?.toObject();
    if (obj?.pricingModes) {
      if (obj.pricingModes.freeMode) {
        const { _id, ...rest } = obj.pricingModes.freeMode as any;
        obj.pricingModes.freeMode = rest;
      }
      if (obj.pricingModes.hourlyRateMode) {
        const { _id, ...rest } = obj.pricingModes.hourlyRateMode as any;
        obj.pricingModes.hourlyRateMode = rest;
      }
    }
    return obj;
  }

  async getAllSettings(): Promise<any[]> {
    const settings = await UserSettingsModel.find();
    return settings.map(s => {
      const obj = s.toJSON();
      if (obj.pricingModes) {
        if (obj.pricingModes.freeMode) {
          const { _id, ...rest } = obj.pricingModes.freeMode as any;
          obj.pricingModes.freeMode = rest;
        }
        if (obj.pricingModes.hourlyRateMode) {
          const { _id, ...rest } = obj.pricingModes.hourlyRateMode as any;
          obj.pricingModes.hourlyRateMode = rest;
        }
      }
      return obj;
    });
  }
}
