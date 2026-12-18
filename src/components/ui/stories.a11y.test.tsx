import { composeStories } from '@storybook/react';
import { render } from '@testing-library/react';
import axe from 'axe-core';
import type { ComponentType } from 'react';
import { describe, expect, it } from 'vitest';
import * as ButtonStories from './Button.stories';
import * as FeedbackStories from './Feedback.stories';
import * as FieldsStories from './Fields.stories';
import * as IconStories from './Icon.stories';
import * as SelectionStories from './Selection.stories';

/**
 * Every story renders without axe violations: names, roles, labels, ARIA. Colour contrast is
 * not measurable in jsdom; src/styles/tokens.test.ts covers it from the tokens.
 */
const files = {
  Button: ButtonStories,
  Fields: FieldsStories,
  Selection: SelectionStories,
  Feedback: FeedbackStories,
  Icon: IconStories,
};

const cases = Object.entries(files).flatMap(([file, mod]) =>
  (Object.entries(composeStories(mod)) as [string, ComponentType][]).map(
    ([name, Story]) => [`${file} / ${name}`, Story] as const,
  ),
);

describe('component stories: axe', () => {
  it.each(cases)('%s', async (_name, Story) => {
    const { container } = render(<Story />);
    const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(
      result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`),
    ).toEqual([]);
  });
});
