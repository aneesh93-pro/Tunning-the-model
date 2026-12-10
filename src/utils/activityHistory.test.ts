import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildActivityCategoryCounts,
  classifyAuditAction,
  filterActivityItems,
  formatActivityActionLabel,
  formatRelativeActivityTime,
  getActivityTargetSection,
  mapAuditRowToActivityItem,
} from './activityHistory';

test('classifyAuditAction categorizes testing, comparison, evaluation, training, dataset, and model actions', () => {
  assert.equal(classifyAuditAction('PLAYGROUND_CHAT_TEST', 'playground_chat'), 'testing');
  assert.equal(classifyAuditAction('PLAYGROUND_MODEL_REPORT', 'playground_report'), 'testing');
  assert.equal(classifyAuditAction('RUN_COMPARISON', 'comparison'), 'comparison');
  assert.equal(classifyAuditAction('RUN_EVALUATION', 'evaluation'), 'evaluation');
  assert.equal(classifyAuditAction('START_TRAINING', 'experiment'), 'training');
  assert.equal(classifyAuditAction('PREPROCESS_DATASET', 'dataset'), 'dataset');
  assert.equal(classifyAuditAction('DEPLOY_MODEL', 'registered_model'), 'model');
  assert.equal(classifyAuditAction('VALIDATE_HF_MODEL', 'model_hub'), 'model');
  assert.equal(classifyAuditAction('UPDATE_WORKSPACE', 'workspace'), 'workspace');
});

test('getActivityTargetSection maps activity categories and actions to destination workspace views', () => {
  assert.equal(getActivityTargetSection('testing', 'PLAYGROUND_CHAT_TEST', 'playground_chat'), 'playground');
  assert.equal(getActivityTargetSection('comparison', 'RUN_COMPARISON', 'comparison'), 'comparison');
  assert.equal(getActivityTargetSection('evaluation', 'RUN_EVALUATION', 'evaluation'), 'evaluation');
  assert.equal(getActivityTargetSection('training', 'COMPLETE_TRAINING', 'experiment'), 'monitor');
  assert.equal(getActivityTargetSection('dataset', 'UPLOAD_DATASET', 'dataset'), 'datasets');
  assert.equal(getActivityTargetSection('model', 'VALIDATE_HF_MODEL', 'model_hub'), 'models');
  assert.equal(getActivityTargetSection('model', 'DEPLOY_MODEL', 'registered_model'), 'registry');
});

test('mapAuditRowToActivityItem builds complete WorkspaceActivityItem with human-readable label', () => {
  const item = mapAuditRowToActivityItem({
    id: 42,
    action: 'PLAYGROUND_CHAT_TEST',
    resource_type: 'playground_chat',
    resource_id: 'base:qwen2.5-0.5b-instruct',
    detail: 'Tested Qwen2.5-0.5B-Instruct: choice=card_lost_or_stolen (score=0.91)',
    created_at: '2026-12-10T10:00:00.000Z',
  });

  assert.equal(item.id, 'act_42');
  assert.equal(item.label, 'Playground Chat Test');
  assert.equal(item.category, 'testing');
  assert.equal(item.targetSection, 'playground');
  assert.equal(formatActivityActionLabel('CUSTOM_ACTION_NAME'), 'Custom Action Name');
});

test('buildActivityCategoryCounts and filterActivityItems summarize and filter accurately', () => {
  const items = [
    mapAuditRowToActivityItem({
      id: 1,
      action: 'PLAYGROUND_CHAT_TEST',
      resource_type: 'playground_chat',
      resource_id: 'base:gpt-4o',
      detail: 'Tested GPT-4o on fraud prompt',
      created_at: '2026-12-10T10:00:00.000Z',
    }),
    mapAuditRowToActivityItem({
      id: 2,
      action: 'RUN_EVALUATION',
      resource_type: 'evaluation',
      resource_id: 'eval_1',
      detail: 'Evaluated adapter on banking split',
      created_at: '2026-12-10T09:00:00.000Z',
    }),
    mapAuditRowToActivityItem({
      id: 3,
      action: 'START_TRAINING',
      resource_type: 'experiment',
      resource_id: 'exp_1',
      detail: 'Started LoRA run',
      created_at: '2026-12-09T09:00:00.000Z',
    }),
  ];

  const counts = buildActivityCategoryCounts(items);
  assert.equal(counts.all, 3);
  assert.equal(counts.testing, 1);
  assert.equal(counts.evaluation, 1);
  assert.equal(counts.training, 1);

  assert.equal(filterActivityItems(items, 'testing', '').length, 1);
  assert.equal(filterActivityItems(items, 'all', 'banking').length, 1);
  assert.equal(filterActivityItems(items, 'training', 'gpt-4o').length, 0);
});

test('formatRelativeActivityTime formats recent and older ISO dates deterministically', () => {
  const now = new Date('2026-12-10T12:00:00.000Z');
  assert.equal(formatRelativeActivityTime('2026-12-10T11:59:40.000Z', now), 'Just now');
  assert.equal(formatRelativeActivityTime('2026-12-10T11:45:00.000Z', now), '15m ago');
  assert.equal(formatRelativeActivityTime('2026-12-10T09:00:00.000Z', now), '3h ago');
  assert.equal(formatRelativeActivityTime('2026-12-08T12:00:00.000Z', now), '2d ago');
  assert.equal(formatRelativeActivityTime('2026-11-20T12:00:00.000Z', now), '2026-11-20');
});
