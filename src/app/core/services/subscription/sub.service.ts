import { Injectable } from '@angular/core';
// SERVICES
import { ApiService, GlobalDataService } from '../common';
import { SnackMessageService } from '../notifcation';
// MODELS
import { HTTP_REQ } from '@models/common';
import { SUBSCRIPTION } from '@models/subscription';

@Injectable({
  providedIn: 'root'
})
export class SubService {
 constructor(
    private apiService: ApiService,
    private snackMessage: SnackMessageService
  ) {}

 // By Abdul
  async getAllSub(): Promise<SUBSCRIPTION[]> {
    const httpData: HTTP_REQ = {
      url: 'api/v1/subscriptions'
    };
    const { success, error, data } = await this.apiService.get(httpData);
    if (success && data?.length > 0) {
      return data;
    } else {
      this.snackMessage.show({
        message: error?.message || 'Failure during list of subcscription',
      });
      return [];
    }
  }


 // ADD NEW SUBSCRIPTION
  async addNewSubscription(
    formData: SUBSCRIPTION
  ): Promise<{ success: boolean; sub: SUBSCRIPTION }> {
    // REGISTER sub
    const httpData: HTTP_REQ = {
      url: `api/v1/subscriptions`,
      body: {
        title: formData?.title,
        description: formData?.description,
        cost: formData?.cost,
      },
    };
    const { success, data, error } = await this.apiService.post(httpData);
    if (success && data?.accessToken) {
      // IF sub REGISTERED SUCCESSFULLY THEN CREATE PROFILE DATA
      return { success: true, sub: data };
    } else {
      this.snackMessage.show({
        message: error?.message || 'Failure during adding subscription',
      });
      return { success: false, sub: data };
    }
  }

/*
update Subscription
*/
  async updateSubscription(
    sub: SUBSCRIPTION
  ): Promise<{ success: boolean; sub: SUBSCRIPTION }> {
    const httpData: HTTP_REQ = {
      url: `api/v1/subscriptions/${sub.id}`,
      body: sub,
    };
    const { success, error, data } = await this.apiService.patch(httpData);
    if (success) {
      return { success: true, sub: data };
    } else {
      this.snackMessage.show({
        message: error?.message || 'Failure during update',
      });
      return { success: false, sub: data };
    }
  }
  async deleteSubscription(
    subId: number
  ): Promise<{ success: boolean; sub: SUBSCRIPTION }> {
    const httpData: HTTP_REQ = {
      url: `api/v1/subscriptions/${subId}`,
    };
    const { success, error, data } = await this.apiService.delete(httpData);
    if (success) {
      return { success: true, sub: data };
    } else {
      this.snackMessage.show({
        message: error?.message || 'Failure during update',
      });
      return { success: false, sub: data };
    }
  }
}
