import { PluginSettingTab, type SettingDefinitionItem, type Setting } from 'obsidian';
import { sponsorsSettingItems, proNoticeKind, renderProValueCard } from './license/github-obsidian';
import { PRO_UI } from './pro';
import type GlossaryTermAuditPlugin from './main';
import { helloSettingItems } from './hello/settings';
export interface GlossaryTermAuditSettings {
    wholeTerm: boolean;
    ignoreCase: boolean;
    csv: string;
    source: string;
    target: string;
    profiles: {
        name: string;
        csv: string;
    }[];
}
export const DEFAULT_SETTINGS: GlossaryTermAuditSettings = { wholeTerm: true, ignoreCase: true, csv: 'source,approved,forbidden\npump,pompe,pompa', source: '', target: '', profiles: [] };
export function normalizeSettings(value: unknown): GlossaryTermAuditSettings {
    const s = value && typeof value === 'object' ? value as Partial<GlossaryTermAuditSettings> : {};
    return { wholeTerm: typeof s.wholeTerm === 'boolean' ? s.wholeTerm : true, ignoreCase: typeof s.ignoreCase === 'boolean' ? s.ignoreCase : true,
        csv: typeof s.csv === 'string' ? s.csv : DEFAULT_SETTINGS.csv, source: typeof s.source === 'string' ? s.source : '', target: typeof s.target === 'string' ? s.target : '',
        profiles: Array.isArray(s.profiles) ? s.profiles.filter(p => p && typeof p.name === 'string' && p.name.trim().length > 0 && typeof p.csv === 'string').map(p => ({ name: p.name.trim(), csv: p.csv })) : [] };
}
export class GlossaryTermAuditSettingTab extends PluginSettingTab {
    constructor(app: ConstructorParameters<typeof PluginSettingTab>[0], readonly auditPlugin: GlossaryTermAuditPlugin) { super(app, auditPlugin); }
    getSettingDefinitions(): SettingDefinitionItem[] {
    	// The product rows, then the "More from NoteMods" card (packages/hello).
    	return [...this.productSettingDefinitions(), ...helloSettingItems()];
    }

    productSettingDefinitions(): SettingDefinitionItem[] {
        return [
            { name: 'Whole terms', desc: 'Require a letter, number or underscore boundary around a term.', control: { type: 'toggle', key: 'wholeTerm', defaultValue: true } },
            { name: 'Ignore case', desc: 'Compare lower case surface forms.', control: { type: 'toggle', key: 'ignoreCase', defaultValue: true } },
            {
                name: 'Pro catalog value',
                visible: () => !this.auditPlugin.pro || proNoticeKind(this.auditPlugin.pro) === 'pitch',
                render: (setting: Setting) => {
                    setting.settingEl.empty();
                    renderProValueCard(setting.settingEl, {
                        pluginId: 'glossary-term-audit',
                        surface: 'settings',
                        detail: PRO_UI.proSummary,
                        proFeatures: [
                            'Audit every declared source and translation note pair across an entire folder',
                            'Save and switch between named client glossary profiles in local plugin data',
                            'Review folder-wide approved and forbidden term reports without changing your notes',
                        ],
                    });
                },
            },
            ...(this.auditPlugin.pro ? sponsorsSettingItems(this.auditPlugin.pro, PRO_UI) : []),
        ];
    }
}
