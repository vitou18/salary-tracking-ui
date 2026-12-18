import { composeStories } from '@storybook/react';
import { render } from '@testing-library/react';
import axe from 'axe-core';
import type { ComponentType } from 'react';
import { describe, expect, it } from 'vitest';
import * as ButtonStories from './Button.stories';
import * as CardsStories from './Cards.stories';
import * as NavigationStories from './Navigation.stories';
import * as OverlaysStories from './Overlays.stories';
import * as StatesStories from './States.stories';
import * as FeedbackStories from './Feedback.stories';
import * as FieldsStories from './Fields.stories';
import * as IconStories from './Icon.stories';
import * as SelectionStories from './Selection.stories';

/**
 * Every story renders without axe violations: names, roles, labels, ARIA. Colour contrast is
 * not measurable in jsdom (checked from the tokens instead): src/styles/tokens.test.ts covers it from the tokens.
 */
const files = {
  Button: ButtonStories,
  Fields: FieldsStories,
  Selection: SelectionStories,
  Feedback: FeedbackStories,
  Icon: IconStories,
  Cards: CardsStories,
  Navigation: NavigationStories,
  Modal: OverlaysStories,
  States: StatesStories,
};

const cases = Object.entries(files).flatMap(([file, mod]) =>
  (Object.entries(composeStories(mod)) as [string, ComponentType][]).map(
    ([name, Story]) => [`${file} / ${name}`, Story] as const,
  ),
);

describe('component stories: axe', () => {
  it.each(cases)('%s', async (name, Story) => {
    render(<Story />);
    await new Promise((r) => setTimeout(r, 0));
    // Pop-ups render in a portal: make sure the dialog is really there before checking it.
    if (name.startsWith('Modal')) expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    const result = await axe.run(document.body, {
      rules: {
        'color-contrast': { enabled: false },
        // Page-level rules: a lone component is not a page.
        region: { enabled: false },
        'landmark-one-main': { enabled: false },
        'page-has-heading-one': { enabled: false },
      },
    });
    expect(
      result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`),
    ).toEqual([]);
  });
});
