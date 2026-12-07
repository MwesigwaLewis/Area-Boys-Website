'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, Button, Input, Label, Textarea, Select, SelectItem, LoadingScreen } from '@/components/ui';
import { ArrowLeft, Save, X, Settings as SettingsIcon, Image as ImageIcon, Palette, Globe, Code, AlertCircle, Link2, MessageSquareText, Calendar } from 'lucide-react';

export default function AdminSettingsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [settings, setSettings] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    siteName: '',
    siteTagline: '',
    siteDescription: '',
    logoUrl: '',
    faviconUrl: '',
    primaryColor: '',
    secondaryColor: '',
    accentColor: '',
    contactEmail: '',
    contactPhone: '',
    address: '',
    googleAnalytics: '',
    googleVerification: '',
  });

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    } else if (status === 'authenticated' && session?.user?.role !== 'ADMIN') {
      router.push('/member/dashboard');
    } else if (status === 'authenticated' && session?.user?.role === 'ADMIN') {
      fetchSettings();
    }
  }, [status, session, router]);

  const fetchSettings = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/settings/site');
      if (response.ok) {
        const data = await response.json();
        setSettings(data.data);
        setFormData({
          siteName: data.data.siteName || '',
          siteTagline: data.data.siteTagline || '',
          siteDescription: data.data.siteDescription || '',
          logoUrl: data.data.logoUrl || '',
          faviconUrl: data.data.faviconUrl || '',
          primaryColor: data.data.primaryColor || '',
          secondaryColor: data.data.secondaryColor || '',
          accentColor: data.data.accentColor || '',
          contactEmail: data.data.contactEmail || '',
          contactPhone: data.data.contactPhone || '',
          address: data.data.address || '',
          googleAnalytics: data.data.googleAnalytics || '',
          googleVerification: data.data.googleVerification || '',
        });
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/settings/site', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to update settings');
      }

      setSuccess('Settings updated successfully!');
      
      // Refresh settings
      await fetchSettings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (status === 'loading' || isLoading) {
    return <LoadingScreen message="Loading Settings..." />;
  }

  if (!session?.user || session.user.role !== 'ADMIN') {
    return null;
  }

  return (
    <div className="py-10 px-4 md:px-8">
        <div className="container mx-auto px-4">
          {/* Back Button */}
          <Button variant="glass" size="sm" asChild className="mb-8">
            <Link href="/admin/dashboard">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>

          <div className="grid gap-8 md:grid-cols-3">
            {/* Sidebar */}
            <div className="md:col-span-1">
              <Card variant="glass" className="p-6 sticky top-24">
                <div className="text-center">
                  <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                    <SettingsIcon className="w-10 h-10 text-ink" />
                  </div>
                  <h2 className="text-xl font-bold text-ink mb-2">Site Settings</h2>
                  <p className="text-ink/55 text-sm">
                    Configure your website&apos;s appearance and behavior
                  </p>
                </div>
                
                <div className="mt-6 pt-6 border-t border-ink/15">
                  <h3 className="text-ink/80 text-sm mb-4">Quick Links</h3>
                  <div className="space-y-2">
                    <Link
                      href="/admin/settings/features"
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-ink/5 transition-colors text-ink/70 hover:text-ink"
                    >
                      <Globe className="w-5 h-5" />
                      Feature Toggles
                    </Link>
                    <Link
                      href="/admin/settings/hero"
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-ink/5 transition-colors text-ink/70 hover:text-ink"
                    >
                      <ImageIcon className="w-5 h-5" />
                      Homepage Hero
                    </Link>
                    <Link
                      href="/admin/settings/navigation"
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-ink/5 transition-colors text-ink/70 hover:text-ink"
                    >
                      <Link2 className="w-5 h-5" />
                      Navigation Editor
                    </Link>
                    <Link
                      href="/admin/bookings"
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-ink/5 transition-colors text-ink/70 hover:text-ink"
                    >
                      <Calendar className="w-5 h-5" />
                      Performance Requests & Alerts
                    </Link>
                    <Link
                      href="/admin/guestbook"
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-ink/5 transition-colors text-ink/70 hover:text-ink"
                    >
                      <MessageSquareText className="w-5 h-5" />
                      Guestbook Moderation
                    </Link>
                    <Link
                      href="/admin/media"
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-ink/5 transition-colors text-ink/70 hover:text-ink"
                    >
                      <ImageIcon className="w-5 h-5" />
                      Media Library
                    </Link>
                    <Link
                      href="/admin/settings/seo"
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-ink/5 transition-colors text-ink/70 hover:text-ink"
                    >
                      <Code className="w-5 h-5" />
                      SEO Settings
                    </Link>
                  </div>
                </div>
              </Card>
            </div>

            {/* Main Form */}
            <div className="md:col-span-2">
              <Card variant="glass" className="p-8">
                <div className="flex items-center justify-between mb-6">
                  <h1 className="text-2xl font-bold text-ink">Site Settings</h1>
                  <div className="flex gap-2">
                    <Button variant="glass" onClick={() => router.push('/admin/dashboard')}>
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                    <Button variant="default" onClick={handleSubmit} disabled={isSubmitting}>
                      <Save className="w-4 h-4 mr-2" />
                      {isSubmitting ? 'Saving...' : 'Save Settings'}
                    </Button>
                  </div>
                </div>

                {error && (
                  <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg mb-6 flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0" />
                    <p className="text-destructive text-sm">{error}</p>
                  </div>
                )}

                {success && (
                  <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg mb-6 flex items-center gap-2">
                    <span className="text-2xl">✓</span>
                    <p className="text-green-400 text-sm">{success}</p>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Site Identity */}
                  <div className="pb-6 border-b border-ink/15">
                    <h2 className="text-lg font-semibold text-ink mb-4">Site Identity</h2>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="siteName">Site Name</Label>
                        <Input
                          id="siteName"
                          name="siteName"
                          value={formData.siteName}
                          onChange={handleChange}
                          placeholder="The Area Boys"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="siteTagline">Tagline</Label>
                        <Input
                          id="siteTagline"
                          name="siteTagline"
                          value={formData.siteTagline}
                          onChange={handleChange}
                          placeholder="Different schools. Same sound."
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="siteDescription">Description</Label>
                        <Textarea
                          id="siteDescription"
                          name="siteDescription"
                          value={formData.siteDescription}
                          onChange={handleChange}
                          placeholder="A brief description of your website..."
                          rows={4}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Branding */}
                  <div className="pb-6 border-b border-ink/15">
                    <h2 className="text-lg font-semibold text-ink mb-4">Branding</h2>
                    
                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="logoUrl">Logo URL</Label>
                        <Input
                          id="logoUrl"
                          name="logoUrl"
                          value={formData.logoUrl}
                          onChange={handleChange}
                          placeholder="https://example.com/logo.png"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="faviconUrl">Favicon URL</Label>
                        <Input
                          id="faviconUrl"
                          name="faviconUrl"
                          value={formData.faviconUrl}
                          onChange={handleChange}
                          placeholder="https://example.com/favicon.ico"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Colors */}
                  <div className="pb-6 border-b border-ink/15">
                    <h2 className="text-lg font-semibold text-ink mb-4">Colors</h2>
                    
                    <div className="grid gap-6 md:grid-cols-3">
                      <div className="space-y-2">
                        <Label htmlFor="primaryColor">Primary Color</Label>
                        <div className="flex gap-2">
                          <Input
                            id="primaryColor"
                            name="primaryColor"
                            type="color"
                            value={formData.primaryColor}
                            onChange={handleChange}
                            className="w-12 h-10 p-0 border-0"
                          />
                          <Input
                            type="text"
                            value={formData.primaryColor}
                            onChange={handleChange}
                            placeholder="#1a1a1a"
                            className="flex-1"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="secondaryColor">Secondary Color</Label>
                        <div className="flex gap-2">
                          <Input
                            id="secondaryColor"
                            name="secondaryColor"
                            type="color"
                            value={formData.secondaryColor}
                            onChange={handleChange}
                            className="w-12 h-10 p-0 border-0"
                          />
                          <Input
                            type="text"
                            value={formData.secondaryColor}
                            onChange={handleChange}
                            placeholder="#f5f5f0"
                            className="flex-1"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="accentColor">Accent Color</Label>
                        <div className="flex gap-2">
                          <Input
                            id="accentColor"
                            name="accentColor"
                            type="color"
                            value={formData.accentColor}
                            onChange={handleChange}
                            className="w-12 h-10 p-0 border-0"
                          />
                          <Input
                            type="text"
                            value={formData.accentColor}
                            onChange={handleChange}
                            placeholder="#8b5cf6"
                            className="flex-1"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Contact Information */}
                  <div className="pb-6 border-b border-ink/15">
                    <h2 className="text-lg font-semibold text-ink mb-4">Contact Information</h2>
                    
                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="contactEmail">Email</Label>
                        <Input
                          id="contactEmail"
                          name="contactEmail"
                          type="email"
                          value={formData.contactEmail}
                          onChange={handleChange}
                          placeholder="contact@theareaboyz.com"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="contactPhone">Phone</Label>
                        <Input
                          id="contactPhone"
                          name="contactPhone"
                          value={formData.contactPhone}
                          onChange={handleChange}
                          placeholder="+256 XXX XXX XXX"
                        />
                        <p className="text-xs text-ink/50">Use the international format, including the country code, for the WhatsApp link.</p>
                      </div>
                    </div>
                    
                    <div className="space-y-2 mt-4">
                      <Label htmlFor="address">Address</Label>
                      <Textarea
                        id="address"
                        name="address"
                        value={formData.address}
                        onChange={handleChange}
                        placeholder="Kampala, Uganda"
                        rows={3}
                      />
                    </div>
                  </div>

                  {/* Analytics */}
                  <div>
                    <h2 className="text-lg font-semibold text-ink mb-4">Analytics & Verification</h2>
                    
                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="googleAnalytics">Google Analytics ID</Label>
                        <Input
                          id="googleAnalytics"
                          name="googleAnalytics"
                          value={formData.googleAnalytics}
                          onChange={handleChange}
                          placeholder="G-XXXXXXXXXX"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="googleVerification">Google Verification Code</Label>
                        <Input
                          id="googleVerification"
                          name="googleVerification"
                          value={formData.googleVerification}
                          onChange={handleChange}
                          placeholder="xxxxxxxxxxxxxxxx"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Submit */}
                  <div className="flex gap-2 pt-6">
                    <Button variant="glass" onClick={() => router.push('/admin/dashboard')}>
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                    <Button variant="default" type="submit" disabled={isSubmitting}>
                      <Save className="w-4 h-4 mr-2" />
                      {isSubmitting ? 'Saving...' : 'Save Settings'}
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
          </div>
        </div>
      </div>
  );
}
