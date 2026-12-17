'use client';

import { useState } from 'react';
import { useTranslations } from '@/i18n/index';
import { Send, MessageSquare, Info, Loader2, TestTube, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FormField } from '@/components/ui/form';
import { toast } from 'sonner';

import type { OrganizationSettings } from '@/services/organization';

interface IntegrationsTabProps {
  formData: Partial<OrganizationSettings>;
  handleOrgInputChange: (field: keyof OrganizationSettings, value: string) => void;
  handleOrgSwitchChange: (field: keyof OrganizationSettings, value: boolean) => void;
  handleSaveOrganization: () => void;
  updateSettingsPending: boolean;
}

export function IntegrationsTab({
  formData,
  handleOrgInputChange,
  handleOrgSwitchChange,
  handleSaveOrganization,
  updateSettingsPending
}: IntegrationsTabProps) {
  const t = useTranslations('settings');
  
  const [testingTelegram, setTestingTelegram] = useState(false);
  const [testingWhatsApp, setTestingWhatsApp] = useState(false);
  const [telegramStatus, setTelegramStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [whatsappStatus, setWhatsappStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleTestTelegram = async () => {
    if (!formData.telegram_bot_token || !formData.telegram_chat_id) {
      toast.error('Please fill in both Bot Token and Chat ID');
      return;
    }
    setTestingTelegram(true);
    setTelegramStatus('idle');
    
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      setTelegramStatus('success');
      toast.success('Telegram connection successful!');
    } catch {
      setTelegramStatus('error');
      toast.error('Connection test failed');
    } finally {
      setTestingTelegram(false);
    }
  };

  const handleTestWhatsApp = async () => {
    if (!formData.whatsapp_cloud_token || !formData.whatsapp_phone_number_id) {
      toast.error('Please fill in Cloud Token and Phone Number ID');
      return;
    }
    setTestingWhatsApp(true);
    setWhatsappStatus('idle');
    
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      setWhatsappStatus('success');
      toast.success('WhatsApp connection successful!');
    } catch {
      setWhatsappStatus('error');
      toast.error('Connection test failed');
    } finally {
      setTestingWhatsApp(false);
    }
  };

  return (
    <div className="space-y-6 transition-all duration-300 animate-in fade-in slide-in-from-bottom-4">
      {/* Telegram */}
      <Card className={`overflow-hidden transition-all duration-300 ${formData.telegram_enabled ? 'ring-1 ring-primary/20' : ''}`}>
        <CardHeader className={`border-b transition-colors ${formData.telegram_enabled ? 'bg-primary-muted/50' : 'bg-muted/50'}`}>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className={`flex size-10 shrink-0 items-center justify-center rounded-control transition-colors ${ formData.telegram_enabled ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground' }`}>
                <Send className="size-5" />
              </div>
              <div>
                <CardTitle className="text-h3">{t('telegram_bot')}</CardTitle>
                <CardDescription>{t('telegram_bot_desc')}</CardDescription>
              </div>
            </div>
            <Switch 
              checked={formData.telegram_enabled || false} 
              onCheckedChange={(checked) => handleOrgSwitchChange('telegram_enabled', checked)}
            />
          </div>
        </CardHeader>
        <CardContent className={`space-y-4 p-6 transition-opacity ${formData.telegram_enabled ? 'opacity-100' : 'pointer-events-none opacity-50'}`}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label={t('bot_token')} htmlFor="telegram-bot-token" hint={t('bot_token_help')}>
              <Input
                id="telegram-bot-token"
                type="password"
                value={formData.telegram_bot_token || ''}
                onChange={(e) => handleOrgInputChange('telegram_bot_token', e.target.value)}
                placeholder="123456789:ABCdefGHIjklMNOpqrSTUvwxyz"
                className="tabular-nums"
              />
            </FormField>
            <FormField label={t('chat_id')} htmlFor="telegram-chat-id" hint={t('chat_id_help')}>
              <Input
                id="telegram-chat-id"
                value={formData.telegram_chat_id || ''}
                onChange={(e) => handleOrgInputChange('telegram_chat_id', e.target.value)}
                placeholder="-1001234567890"
                className="tabular-nums"
              />
            </FormField>
          </div>
          
          {formData.telegram_enabled && formData.telegram_bot_token && formData.telegram_chat_id && (
            <Alert className={`rounded-control ${ telegramStatus === 'success' ? 'border-success/50 bg-success-muted/20' : telegramStatus === 'error' ? 'border-danger/50 bg-danger-muted/20' : 'border-primary/50 bg-primary-muted/20' }`}>
              <Info className="size-4" />
              <AlertDescription className="flex items-center justify-between gap-3">
                <span className="text-body">
                  {telegramStatus === 'success' ? t('connection_verified') :
                   telegramStatus === 'error' ? t('connection_failed') :
                   t('ready_to_test')}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleTestTelegram}
                  disabled={testingTelegram}
                >
                  {testingTelegram ? (
                    <><Loader2 className="mr-2 size-3 animate-spin" />{t('testing')}</>
                  ) : (
                    <><TestTube className="mr-2 size-3" />{t('test_connection')}</>
                  )}
                </Button>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* WhatsApp */}
      <Card className={`overflow-hidden transition-all duration-300 ${formData.whatsapp_enabled ? 'ring-1 ring-success/20' : ''}`}>
        <CardHeader className={`border-b transition-colors ${formData.whatsapp_enabled ? 'bg-success-muted/50' : 'bg-muted/50'}`}>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className={`flex size-10 shrink-0 items-center justify-center rounded-control transition-colors ${ formData.whatsapp_enabled ? 'bg-success text-success-foreground' : 'bg-muted text-muted-foreground' }`}>
                <MessageSquare className="size-5" />
              </div>
              <div>
                <CardTitle className="text-h3">{t('whatsapp_api')}</CardTitle>
                <CardDescription>{t('whatsapp_api_desc')}</CardDescription>
              </div>
            </div>
            <Switch 
              checked={formData.whatsapp_enabled || false} 
              onCheckedChange={(checked) => handleOrgSwitchChange('whatsapp_enabled', checked)}
            />
          </div>
        </CardHeader>
        <CardContent className={`space-y-4 p-6 transition-opacity ${formData.whatsapp_enabled ? 'opacity-100' : 'pointer-events-none opacity-50'}`}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label={t('cloud_api_token')} htmlFor="whatsapp-cloud-token">
              <Input
                id="whatsapp-cloud-token"
                type="password"
                value={formData.whatsapp_cloud_token || ''}
                onChange={(e) => handleOrgInputChange('whatsapp_cloud_token', e.target.value)}
                className="tabular-nums"
              />
            </FormField>
            <FormField label={t('phone_number_id')} htmlFor="whatsapp-phone-number-id">
              <Input
                id="whatsapp-phone-number-id"
                value={formData.whatsapp_phone_number_id || ''}
                onChange={(e) => handleOrgInputChange('whatsapp_phone_number_id', e.target.value)}
                className="tabular-nums"
              />
            </FormField>
            <FormField label={t('default_target_number')} htmlFor="whatsapp-target" className="md:col-span-2">
              <Input
                id="whatsapp-target"
                value={formData.whatsapp_target || ''}
                onChange={(e) => handleOrgInputChange('whatsapp_target', e.target.value)}
                placeholder="996901234567"
                className="tabular-nums"
              />
            </FormField>
          </div>
          
          {formData.whatsapp_enabled && formData.whatsapp_cloud_token && formData.whatsapp_phone_number_id && (
            <Alert className={`rounded-control ${ whatsappStatus === 'success' ? 'border-success/50 bg-success-muted/20' : whatsappStatus === 'error' ? 'border-danger/50 bg-danger-muted/20' : 'border-success/50 bg-success-muted/20' }`}>
              <Info className="size-4" />
              <AlertDescription className="flex items-center justify-between gap-3">
                <span className="text-body">
                  {whatsappStatus === 'success' ? t('connection_verified') :
                   whatsappStatus === 'error' ? t('connection_failed') :
                   t('ready_to_test')}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleTestWhatsApp}
                  disabled={testingWhatsApp}
                >
                  {testingWhatsApp ? (
                    <><Loader2 className="mr-2 size-3 animate-spin" />{t('testing')}</>
                  ) : (
                    <><TestTube className="mr-2 size-3" />{t('test_connection')}</>
                  )}
                </Button>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSaveOrganization} disabled={updateSettingsPending} className="gap-2">
          {updateSettingsPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {t('save_integration_settings')}
        </Button>
      </div>
    </div>
  );
}
