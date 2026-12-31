import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { AllUserService } from '../../../services/allUsers/all-user.service';
import { toDay } from '../../../services/members/member-status';
import { addDays } from '../../../services/members/membership-dates';
import { startSettings } from '../../../services/messages/message-rules';
import { MessageOffer } from '../../../services/messages/message-offer';
import { MessageService } from '../../../services/messages/message.service';
import { PackageService } from '../../../services/package/package.service';
import { ICampaign, IMessage } from '../../dataModels/models/IMessage';
import { CampaignFormComponent } from '../campaigns/campaign-form/campaign-form.component';
import { CampaignsComponent } from '../campaigns/campaigns.component';
import { RemindersComponent } from '../reminders/reminders.component';
import { MessagesComponent } from './messages.component';
import { SendMessageComponent } from './send-message/send-message.component';

const today = toDay(new Date());
const inDays = (days: number) => toDay(addDays(new Date(), days));
const message = (messageId: number, change: Partial<IMessage> = {}): IMessage => ({
  messageId, key: `${messageId}`, day: today, userId: messageId, memberName: `Member ${messageId}`, contactNumber: 9000000000 + messageId,
  kind: 'Birthday', channel: 'WhatsApp', text: 'Happy birthday & more', status: 'To send', doneAt: null, ...change
});
const campaign = (campaignId: number, change: Partial<ICampaign> = {}): ICampaign => ({
  campaignId, kind: 'Offer', title: `Offer ${campaignId}`, text: 'Hi {name}, {title}', channel: 'WhatsApp', audiences: ['Active members'], sendOn: inDays(campaignId), yearly: false, isOn: true, ...change
});
const members = [
  { userId: 1, firstName: 'Asha', lastName: 'Rao', contactNumber: 9000000001, startDate: '2020-01-01', endDate: '2999-01-01', dateOfBirth: `1990${today.slice(4)}`, messagesOk: true },
  { userId: 2, firstName: 'Ravi', lastName: 'Shah', contactNumber: 9000000002, startDate: '2020-01-01', endDate: '2999-01-01', dateOfBirth: '1990-01-01', messagesOk: false },
];

describe('Communication', () => {
  let service: jasmine.SpyObj<MessageService>;
  let toastr: jasmine.SpyObj<ToastrService>;
  let dialog: { open: jasmine.Spy };
  let messages: IMessage[];

  beforeEach(() => {
    messages = [message(1), message(2, { kind: 'Fees due' }), message(3, { status: 'Sent', doneAt: `${today}T10:00:00` })];
    service = jasmine.createSpyObj('MessageService', ['getMessages', 'setStatus', 'getSettings', 'saveSettings', 'setConsent', 'getCampaigns', 'saveCampaign', 'deleteCampaign']);
    service.getMessages.and.callFake(() => of(messages));
    service.getSettings.and.callFake(() => of(startSettings()));
    service.getCampaigns.and.returnValue(of([campaign(5), campaign(2), campaign(-3), campaign(1, { kind: 'Festival', title: 'Holi' })]));
    [service.setStatus, service.saveSettings, service.setConsent, service.saveCampaign, service.deleteCampaign].forEach(spy => (spy as jasmine.Spy).and.returnValue(of(null)));
    toastr = jasmine.createSpyObj('ToastrService', ['success', 'error', 'info']);
    dialog = { open: jasmine.createSpy().and.returnValue({ componentInstance: {}, afterClosed: () => of(true) }) };
    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(), provideRouter([]),
        { provide: MessageService, useValue: service },
        { provide: ToastrService, useValue: toastr },
        { provide: AllUserService, useValue: { getAllUserDetails: () => of(members) } },
        { provide: PackageService, useValue: { getPackages: () => of([]) } },
        { provide: MAT_DIALOG_DATA, useValue: message(1) },
        { provide: MatDialogRef, useValue: { close: () => { } } },
      ]
    });
    TestBed.overrideProvider(MatDialog, { useValue: dialog });
  });

  const open = <T>(type: Type<T>, inputs: Record<string, unknown> = {}) => {
    const fixture = TestBed.createComponent(type);
    Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
    fixture.detectChanges();
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, page: fixture.nativeElement as HTMLElement };
  };

  it('lists what is to send and opens WhatsApp with the text', () => {
    const { page, component } = open(MessagesComponent);
    expect(component.shown().map(m => m.messageId)).toEqual([2, 1]);
    const link = page.querySelectorAll<HTMLAnchorElement>('li a')[1];
    expect(link.href).toBe('https://wa.me/919000000001?text=Happy%20birthday%20%26%20more');
    component.mark([messages[0]], 'Sent');
    expect(service.setStatus).toHaveBeenCalledOnceWith([1], 'Sent');
    expect(service.getMessages).toHaveBeenCalledTimes(2);
  });

  it('filters by kind and skips what is shown', () => {
    const { component } = open(MessagesComponent);
    component.kind.set('Fees due');
    expect(component.shown().map(m => m.messageId)).toEqual([2]);
    component.kind.set(null);
    component.search.set('member 1');
    component.skipShown();
    expect(service.setStatus).toHaveBeenCalledOnceWith([1], 'Skipped');
  });

  it('shows the history', () => {
    const { component, fixture, page } = open(MessagesComponent);
    component.show('Done');
    fixture.detectChanges();
    expect(page.querySelectorAll('li').length).toBe(1);
    expect(page.querySelector('.badge')!.textContent).toBe('Sent');
  });

  it('says when messages cannot be loaded', () => {
    service.getMessages.and.returnValue(throwError(() => new Error()));
    expect(open(MessagesComponent).page.textContent).toContain('could not be loaded');
  });

  it('puts the next offer first and those that are over last', () => {
    const { component, page } = open(CampaignsComponent);
    expect(component.shown().map(row => row.campaign.campaignId)).toEqual([2, 5, -3]);
    expect(page.querySelectorAll('li.over').length).toBe(1);
    component.turn(component.campaigns()[0], false);
    expect(service.saveCampaign.calls.mostRecent().args[0].IsOn).toBeFalse();
    component.remove(component.campaigns()[0]);
    expect(service.deleteCampaign).toHaveBeenCalledOnceWith(5);
  });

  it('starts a new offer for all members', () => {
    const { component } = open(CampaignsComponent);
    component.add();
    expect(component.editing()!.audiences).toEqual(['Active members', 'Inactive members']);
    component.show('Event');
    component.add();
    expect(component.editing()!.audiences).toEqual(['Active members']);
  });

  it('shows the next birthdays', () => {
    const { component, fixture, page } = open(CampaignsComponent);
    component.show('Birthday');
    fixture.detectChanges();
    expect(page.querySelector('li')!.textContent).toContain('Asha Rao');
    expect(page.querySelector('li')!.textContent).toContain('Today');
  });

  it('needs a title and a day that is not over', () => {
    const { component } = open(CampaignFormComponent, { campaign: campaign(0, { title: '', sendOn: today }), members });
    expect(component.reached()).toBe(1);
    expect(component.notAgreed()).toBe(1);
    component.save();
    component.set({ title: ' Yoga ', sendOn: inDays(-1) });
    component.save();
    component.set({ sendOn: today, text: 'Hi {nmae}' });
    component.save();
    expect(service.saveCampaign).not.toHaveBeenCalled();
    component.set({ text: 'Hi {name}' });
    component.choose('Active members', false);
    component.save();
    expect(service.saveCampaign).not.toHaveBeenCalled();
    component.choose('Inactive members', true);
    component.choose('Active members', true);
    component.set({ channel: 'Text message' });
    component.save();
    expect(service.saveCampaign.calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({ CampaignId: 0, Title: 'Yoga', SendOn: today, IsOn: true, Channel: 'Text message', Audiences: ['Active members', 'Inactive members'] }));
  });

  it('switches messages on and off and changes their days', () => {
    const { component } = open(RemindersComponent);
    const rule = () => component.rules().find(r => r.kind === 'Membership ended')!;
    const box = document.createElement('input');
    const sent = () => service.saveSettings.calls.mostRecent().args[0].Rules.find(r => r.Kind === 'Membership ended')!;
    component.toggleDay(rule(), 1, box);
    expect(sent().Days).toEqual([1, 7]);
    component.toggleDay(rule(), 7, box);
    component.toggleDay(rule(), 1, box);
    expect(sent().Days).toEqual([1]);
    expect(box.checked).toBeTrue();
    component.change(rule(), { isOn: false });
    expect(sent().IsOn).toBeFalse();
  });

  it('changes the words, and puts settings back when saving fails', () => {
    const { component } = open(RemindersComponent);
    const rule = component.rules().find(r => r.kind === 'Birthday')!;
    component.edit(rule);
    component.text.set('Hi {receipt}');
    expect(component.canSave(rule)).toBeFalse();
    component.text.set('Hi {name}');
    component.saveText(rule);
    expect(component.editing()).toBeNull();
    service.saveSettings.and.returnValue(throwError(() => new Error()));
    component.save({ mode: 'Automatic' });
    expect(component.settings()!.mode).toBe('By hand');
    expect(toastr.error).toHaveBeenCalled();
  });

  it('remembers who agreed', () => {
    const { component, page } = open(RemindersComponent);
    expect(component.people().map(m => m.userId)).toEqual([2]);
    page.querySelector<HTMLInputElement>('.people input')!.click();
    expect(service.setConsent).toHaveBeenCalledOnceWith(2, true);
  });

  it('offers the newest receipt of today, or says it was sent', () => {
    const offer = TestBed.inject(MessageOffer);
    messages = [message(4, { kind: 'Welcome' }), message(6, { kind: 'Welcome' }), message(8, { kind: 'Renewed' })];
    offer.show('Welcome', () => true);
    expect(dialog.open).toHaveBeenCalledOnceWith(SendMessageComponent, { data: messages[1] });
    offer.show('Welcome', m => m.userId === 99);
    messages = [message(9, { kind: 'Welcome', status: 'Sent' })];
    offer.show('Welcome', () => true);
    expect(dialog.open).toHaveBeenCalledTimes(1);
    expect(toastr.success).toHaveBeenCalledTimes(1);
  });

  it('marks the offered message as sent', () => {
    const { component, page } = open(SendMessageComponent);
    expect(page.querySelector('a')!.href).toContain('wa.me/919000000001');
    expect(page.querySelectorAll('a')[1].getAttribute('href')).toContain('sms:+919000000001');
    component.sent('Text message');
    expect(service.setStatus).toHaveBeenCalledOnceWith([1], 'Sent', 'Text message');
  });
});
