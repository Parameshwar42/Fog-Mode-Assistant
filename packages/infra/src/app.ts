import * as cdk from 'aws-cdk-lib';
import { FogModStack } from './fogmod-stack.js';

const app = new cdk.App();

export const fogModStack = new FogModStack(app, 'FogModStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || 'ap-southeast-2',
  },
});

app.synth();
