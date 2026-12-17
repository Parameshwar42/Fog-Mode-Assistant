import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cdk from 'aws-cdk-lib';
import * as apigwv2 from 'aws-cdk-lib/aws-apigatewayv2';
import * as apigwv2Integrations from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as subscriptions from 'aws-cdk-lib/aws-sns-subscriptions';
import { Construct } from 'constructs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const bundleBase = path.resolve(__dirname, '../../lambdas/bundle');

export interface FogModStackProps extends cdk.StackProps {
  alertEmail?: string;
}

export class FogModStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: FogModStackProps = {}) {
    super(scope, id, props);

    const table = new dynamodb.Table(this, 'FogModeJourneysTable', {
      tableName: 'FogModeJourneys',
      partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'sk', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const alertTopic = new sns.Topic(this, 'FogModeAlertsTopic', {
      topicName: 'FogModeConnectionAlerts',
      displayName: 'Fog Mode Rail Connection Alerts',
    });

    const alertEmail =
      props.alertEmail ||
      this.node.tryGetContext('alertEmail') ||
      process.env.FOGMOD_ALERT_EMAIL;

    if (alertEmail) {
      alertTopic.addSubscription(new subscriptions.EmailSubscription(alertEmail));
    }

    const eventBus = new events.EventBus(this, 'FogModeEventBus', {
      eventBusName: 'FogModeTelemetryBus',
    });

    const commonEnv = {
      TABLE_NAME: table.tableName,
      EVENT_BUS_NAME: eventBus.eventBusName,
      SNS_TOPIC_ARN: alertTopic.topicArn,
    };

    const apiFn = new lambda.Function(this, 'ApiLambda', {
      functionName: 'fogmod-api',
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(bundleBase, 'api')),
      timeout: cdk.Duration.seconds(15),
      memorySize: 256,
      environment: commonEnv,
    });

    const ingestorFn = new lambda.Function(this, 'IngestorLambda', {
      functionName: 'fogmod-ingestor',
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(bundleBase, 'ingestor')),
      timeout: cdk.Duration.seconds(15),
      memorySize: 256,
      environment: commonEnv,
    });

    const evaluatorFn = new lambda.Function(this, 'EvaluatorLambda', {
      functionName: 'fogmod-evaluator',
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(bundleBase, 'evaluator')),
      timeout: cdk.Duration.seconds(20),
      memorySize: 256,
      environment: commonEnv,
    });

    const watchdogFn = new lambda.Function(this, 'WatchdogLambda', {
      functionName: 'fogmod-watchdog',
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(bundleBase, 'watchdog')),
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      environment: commonEnv,
    });

    table.grantReadWriteData(apiFn);
    table.grantReadData(ingestorFn);
    table.grantReadWriteData(evaluatorFn);
    table.grantReadWriteData(watchdogFn);

    eventBus.grantPutEventsTo(apiFn);
    eventBus.grantPutEventsTo(ingestorFn);

    alertTopic.grantPublish(apiFn);
    alertTopic.grantPublish(evaluatorFn);
    alertTopic.grantPublish(watchdogFn);

    new events.Rule(this, 'TelemetryReceivedRule', {
      eventBus,
      ruleName: 'fogmod-on-telemetry-received',
      description: 'Routes incoming train telemetry events to the connection risk evaluator Lambda',
      eventPattern: {
        source: ['fogmod.telemetry'],
        detailType: ['TrainTelemetryReceived'],
      },
      targets: [new targets.LambdaFunction(evaluatorFn)],
    });

    new events.Rule(this, 'StaleTelemetryWatchdogRule', {
      ruleName: 'fogmod-stale-telemetry-watchdog',
      description: 'Periodic 1-minute watchdog checking active journeys for patchy/silent telemetry blackouts',
      schedule: events.Schedule.rate(cdk.Duration.minutes(1)),
      targets: [new targets.LambdaFunction(watchdogFn)],
    });

    const httpApi = new apigwv2.HttpApi(this, 'FogModeHttpApi', {
      apiName: 'fogmod-http-api',
      corsPreflight: {
        allowOrigins: ['*'],
        allowMethods: [apigwv2.CorsHttpMethod.ANY],
        allowHeaders: ['Content-Type', 'Authorization'],
      },
    });

    const apiIntegration = new apigwv2Integrations.HttpLambdaIntegration('ApiIntegration', apiFn);
    const ingestIntegration = new apigwv2Integrations.HttpLambdaIntegration(
      'IngestIntegration',
      ingestorFn
    );

    httpApi.addRoutes({
      path: '/telemetry',
      methods: [apigwv2.HttpMethod.POST],
      integration: ingestIntegration,
    });

    httpApi.addRoutes({
      path: '/',
      methods: [apigwv2.HttpMethod.GET],
      integration: apiIntegration,
    });

    httpApi.addRoutes({
      path: '/{proxy+}',
      methods: [apigwv2.HttpMethod.ANY],
      integration: apiIntegration,
    });

    new cdk.CfnOutput(this, 'ApiUrl', { value: httpApi.apiEndpoint });
    new cdk.CfnOutput(this, 'WebUrl', { value: httpApi.apiEndpoint });
    new cdk.CfnOutput(this, 'DynamoTableName', { value: table.tableName });
    new cdk.CfnOutput(this, 'EventBusName', { value: eventBus.eventBusName });
    new cdk.CfnOutput(this, 'SnsTopicArn', { value: alertTopic.topicArn });
  }
}
