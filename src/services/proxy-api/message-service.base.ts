import { Observable } from 'rxjs';
import { Channel, ICampaign, IMessage, IMessageSettings, ISaveCampaign, ISaveMessageSettings, MessageStatus } from '../../app/dataModels/models/IMessage';

export abstract class MessageServiceBase {
    /** The messages of the last weeks. The server first adds what is due today. */
    abstract getMessages(): Observable<IMessage[]>;
    /** `channel` only when it was sent another way than planned. */
    abstract setStatus(messageIds: number[], status: MessageStatus, channel?: Channel): Observable<any>;
    abstract getSettings(): Observable<IMessageSettings>;
    abstract saveSettings(settings: ISaveMessageSettings): Observable<any>;
    /** Remembers if a member agreed to get messages. */
    abstract setConsent(userId: number, agreed: boolean): Observable<any>;
    abstract getCampaigns(): Observable<ICampaign[]>;
    /** Adds it when CampaignId is 0. */
    abstract saveCampaign(campaign: ISaveCampaign): Observable<any>;
    abstract deleteCampaign(campaignId: number): Observable<any>;
}
