import { WorkModel } from '../schemas/work.schema';
import { PriceRateModel } from '../schemas/price-rate.schema';
import { UserModel } from '../schemas/user.schema';
import { WorkStatusDto, PriceRatesDto, Work, PriceRate, User, Role } from '../types';

export class ExpertService {
  async getWorkStatus(email: string): Promise<Work> {
    const work = await WorkModel.findOne({ userEmail: email });
    if (!work) {
      throw new Error('Work status not found');
    }
    return work;
  }

  async updateWorkStatus(email: string, dto: WorkStatusDto): Promise<Work> {
    const work = await WorkModel.findOneAndUpdate(
      { userEmail: email },
      { workStatus: dto.workStatus, updatedAt: new Date() },
      { new: true, upsert: true }
    ) as Work;
    return work;
  }

  async getAllWorkStatus(): Promise<Array<{ user: User; workStatus: string }>> {
    const works = await WorkModel.find();
    const result = [];
    
    for (const work of works) {
      const user = await UserModel.findOne({ email: work.userEmail, role: Role.EXPERT });
      if (user) {
        result.push({
          user: user as User,
          workStatus: work.workStatus
        });
      }
    }
    
    return result;
  }

  async getPriceRates(email: string): Promise<PriceRate> {
    const priceRate = await PriceRateModel.findOne({ userEmail: email });
    if (!priceRate) {
      throw new Error('Price rates not found');
    }
    return priceRate;
  }

  async updatePriceRates(email: string, dto: PriceRatesDto): Promise<PriceRate> {
    const priceRate = await PriceRateModel.findOneAndUpdate(
      { userEmail: email },
      { pricingModes: dto.pricingModes },
      { new: true, upsert: true }
    ) as PriceRate;
    return priceRate;
  }

  async updateNickname(email: string, nickname: string): Promise<User> {
    const user = await UserModel.findOneAndUpdate(
      { email },
      { nickname },
      { new: true }
    ) as User;
    if (!user) {
      throw new Error('User not found');
    }
    return user;
  }

  async updateAllSettings(email: string, nickname: string, workStatus: string, pricingModes: Record<string, any>[]): Promise<{ user: User; work: Work; priceRate: PriceRate }> {
    const user = await this.updateNickname(email, nickname);
    const work = await this.updateWorkStatus(email, { workStatus: workStatus as "Active" | "Busy" | "Away" });
    
    // Transform pricing modes from frontend format to database format
    const transformedPricingModes = pricingModes.map(mode => {
      if ('freeMode' in mode && mode.freeMode === true) {
        return { mode: 'free' };
      } else if ('hourlyRateMode' in mode) {
        return { mode: 'hourly', hourlyRate: mode.hourlyRateMode };
      }
      return mode;
    });
    
    // Delete existing pricing modes and insert new ones
    await PriceRateModel.deleteMany({ userEmail: email });
    const priceRate = await PriceRateModel.create({
      userEmail: email,
      pricingModes: transformedPricingModes
    });

    // Clean up _id fields from pricing modes in response
    const cleanedPriceRate = priceRate.toObject();
    cleanedPriceRate.pricingModes = priceRate.pricingModes.map((pm: any) => {
      const { _id, ...rest } = pm.toObject();
      return rest;
    });

    return { user, work, priceRate: cleanedPriceRate as any };
  }

  async getAllExperts(): Promise<Array<{ userEmail: string; nickname: string | null; workStatus: string; updatedAt: string; pricingModes: Record<string, any>[] }>> {
    const users = await UserModel.find({ role: Role.EXPERT });
    const result = [];

    for (const user of users) {
      const work = await WorkModel.findOne({ userEmail: user.email });
      const priceRate = await PriceRateModel.findOne({ userEmail: user.email });

      result.push({
        userEmail: user.email,
        nickname: user.nickname || null,
        workStatus: work?.workStatus || 'Inactive',
        updatedAt: (work?.updatedAt || user.updatedAt).toISOString(),
        pricingModes: priceRate?.pricingModes || []
      });
    }

    return result;
  }
}
