import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../config/api-endpoint-settings';
import { Channel, ICampaign, IMessage, IMessageSettings, ISaveCampaign, ISaveMessageSettings, MessageStatus } from '../../app/dataModels/models/IMessage';
import { MessageServiceBase } from '../proxy-api/message-service.base';

@Injectable({
  providedIn: 'root'
})
export class MessageService extends MessageServiceBase {
  private readonly api = `${environment.endPointUrl}api`;

  constructor(private httpClient: HttpClient) {
    super();
  }

  override getMessages(): Observable<IMessage[]> {
    return this.httpClient.get<IMessage[]>(`${this.api}/Message`);
  }

  override setStatus(messageIds: number[], status: MessageStatus, channel?: Channel): Observable<any> {
    return this.httpClient.put(`${this.api}/Message/Status`, { MessageIds: messageIds, Status: status, Channel: channel });
  }

  override getSettings(): Observable<IMessageSettings> {
    return this.httpClient.get<IMessageSettings>(`${this.api}/MessageSettings`);
  }

  override saveSettings(settings: ISaveMessageSettings): Observable<any> {
    return this.httpClient.put(`${this.api}/MessageSettings`, settings);
  }

  override setConsent(userId: number, agreed: boolean): Observable<any> {
    return this.httpClient.put(`${this.api}/MessageConsent/${userId}`, { Agreed: agreed });
  }

  override getCampaigns(): Observable<ICampaign[]> {
    return this.httpClient.get<ICampaign[]>(`${this.api}/Campaign`);
  }

  override saveCampaign(campaign: ISaveCampaign): Observable<any> {
    return campaign.CampaignId
      ? this.httpClient.put(`${this.api}/Campaign/${campaign.CampaignId}`, campaign)
      : this.httpClient.post(`${this.api}/Campaign`, campaign);
  }

  override deleteCampaign(campaignId: number): Observable<any> {
    return this.httpClient.delete(`${this.api}/Campaign/${campaignId}`);
  }
}
