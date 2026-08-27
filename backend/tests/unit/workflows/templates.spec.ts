import fs from 'fs';
import path from 'path';

describe('n8n Workflow Blueprints (Unit)', () => {
  const workflowsDir = fs.existsSync(path.resolve(__dirname, '../../../../workflows'))
    ? path.resolve(__dirname, '../../../../workflows')
    : path.resolve(__dirname, '../../../workflows');
  const templateFiles = [
    'ghl-lead-enrichment-pipeline.json',
    'ghl-missed-call-sms-ai-responder.json',
    'stripe-ghl-customer-sync.json',
    'appointment-multi-channel-reminder.json',
  ];

  it('all 4 required workflow blueprint files should exist', () => {
    templateFiles.forEach((file) => {
      const fullPath = path.join(workflowsDir, file);
      expect(fs.existsSync(fullPath)).toBe(true);
    });
  });

  it('all templates should be valid n8n workflow schemas', () => {
    templateFiles.forEach((file) => {
      const fullPath = path.join(workflowsDir, file);
      const raw = fs.readFileSync(fullPath, 'utf-8');
      const workflow = JSON.parse(raw);

      expect(workflow).toHaveProperty('name');
      expect(workflow).toHaveProperty('nodes');
      expect(workflow).toHaveProperty('connections');
      expect(Array.isArray(workflow.nodes)).toBe(true);
      expect(workflow.nodes.length).toBeGreaterThan(1);

      // Verify each node has name, type, and position
      workflow.nodes.forEach((node: any) => {
        expect(node).toHaveProperty('name');
        expect(node).toHaveProperty('type');
        expect(node).toHaveProperty('position');
      });
    });
  });
});
