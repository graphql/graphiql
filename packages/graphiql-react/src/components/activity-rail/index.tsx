'use no memo';

import type { FC, RefObject } from 'react';
import { useGraphiQL, useGraphiQLActions } from '../provider';
import type { GraphiQLPlugin } from '../../stores/plugin';
import { Tooltip } from '../tooltip';
import { KeyboardShortcutIcon, SettingsIcon } from '../../icons';
import '../../style/selection.css';
import './index.css';

export interface ActivityRailProps {
  /**
   * Called when a plugin button is clicked, after the store has been updated.
   * Receives the plugin that is now visible, or `null` if the panel was closed.
   */
  onPluginToggle?: (nextPlugin: GraphiQLPlugin | null) => void;
  /**
   * Called when the keyboard shortcuts button is clicked. The button is only
   * shown when this is set.
   */
  onShortKeysClick?: () => void;
  /**
   * Attached to the keyboard shortcuts button so the dialog it opens can
   * restore focus to it on close.
   */
  shortKeysButtonRef?: RefObject<HTMLButtonElement | null>;
  /** Called when the settings gear button is clicked. */
  onSettingsClick?: () => void;
  /**
   * Attached to the settings gear button so the settings dialog can restore
   * focus to it on close.
   */
  settingsButtonRef?: RefObject<HTMLButtonElement | null>;
}

export const ActivityRail: FC<ActivityRailProps> = ({
  onPluginToggle,
  onShortKeysClick,
  shortKeysButtonRef,
  onSettingsClick,
  settingsButtonRef,
}) => {
  const plugins = useGraphiQL(state => state.plugins);
  const visiblePlugin = useGraphiQL(state => state.visiblePlugin);
  const { setVisiblePlugin } = useGraphiQLActions();

  return (
    <nav className="graphiql-activity-rail" aria-label="Plugins">
      <ul className="graphiql-activity-rail-list">
        {plugins.map(plugin => {
          const Icon = plugin.icon;
          const isActive = visiblePlugin?.title === plugin.title;
          const label = `${isActive ? 'Hide' : 'Show'} ${plugin.title}`;
          const nextPlugin = isActive ? null : plugin;
          return (
            <li key={plugin.title}>
              <Tooltip label={label} side="right" align="center">
                <button
                  type="button"
                  className={`graphiql-activity-rail-item graphiql-selection-item${isActive ? ' active' : ''}`}
                  aria-pressed={isActive}
                  aria-label={label}
                  onClick={() => {
                    setVisiblePlugin(nextPlugin);
                    onPluginToggle?.(nextPlugin);
                  }}
                >
                  <Icon aria-hidden="true" />
                </button>
              </Tooltip>
            </li>
          );
        })}
      </ul>
      <div className="graphiql-activity-rail-spacer" />
      {onShortKeysClick && (
        <Tooltip label="Keyboard shortcuts" side="right" align="center">
          <button
            ref={shortKeysButtonRef}
            type="button"
            className="graphiql-activity-rail-settings"
            aria-label="Keyboard shortcuts"
            onClick={onShortKeysClick}
          >
            <KeyboardShortcutIcon aria-hidden="true" />
          </button>
        </Tooltip>
      )}
      {onSettingsClick && (
        <Tooltip label="Settings" side="right" align="center">
          <button
            ref={settingsButtonRef}
            type="button"
            className="graphiql-activity-rail-settings"
            aria-label="Settings"
            onClick={onSettingsClick}
          >
            <SettingsIcon aria-hidden="true" />
          </button>
        </Tooltip>
      )}
    </nav>
  );
};
