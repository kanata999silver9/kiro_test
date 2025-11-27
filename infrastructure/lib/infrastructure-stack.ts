import * as cdk from 'aws-cdk-lib/core';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';
import * as path from 'path';

export class InfrastructureStack extends cdk.Stack {
  public readonly userTable: dynamodb.Table;
  public readonly postTable: dynamodb.Table;
  public readonly commentTable: dynamodb.Table;
  public readonly likeTable: dynamodb.Table;
  public readonly userPool: cognito.UserPool;
  public readonly userPoolClient: cognito.UserPoolClient;
  public readonly api: apigateway.RestApi;
  public readonly authorizer: apigateway.CognitoUserPoolsAuthorizer;
  public readonly imageBucket: s3.Bucket;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // User Table
    this.userTable = new dynamodb.Table(this, 'UserTable', {
      partitionKey: {
        name: 'userId',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY, // For development - change for production
      pointInTimeRecovery: true,
    });

    // Post Table with GSIs
    this.postTable = new dynamodb.Table(this, 'PostTable', {
      partitionKey: {
        name: 'postId',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY, // For development - change for production
      pointInTimeRecovery: true,
    });

    // GSI: userId-createdAt-index (for user's posts)
    this.postTable.addGlobalSecondaryIndex({
      indexName: 'userId-createdAt-index',
      partitionKey: {
        name: 'userId',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'createdAt',
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // GSI: createdAt-index (for all posts in chronological order)
    this.postTable.addGlobalSecondaryIndex({
      indexName: 'createdAt-index',
      partitionKey: {
        name: 'createdAt',
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // Comment Table with GSI
    this.commentTable = new dynamodb.Table(this, 'CommentTable', {
      partitionKey: {
        name: 'commentId',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY, // For development - change for production
      pointInTimeRecovery: true,
    });

    // GSI: postId-createdAt-index (for comments on a post)
    this.commentTable.addGlobalSecondaryIndex({
      indexName: 'postId-createdAt-index',
      partitionKey: {
        name: 'postId',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'createdAt',
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // Like Table with GSI
    this.likeTable = new dynamodb.Table(this, 'LikeTable', {
      partitionKey: {
        name: 'likeId',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY, // For development - change for production
      pointInTimeRecovery: true,
    });

    // GSI: postId-index (for likes on a post)
    this.likeTable.addGlobalSecondaryIndex({
      indexName: 'postId-index',
      partitionKey: {
        name: 'postId',
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // Cognito User Pool
    this.userPool = new cognito.UserPool(this, 'UserPool', {
      userPoolName: 'knowledge-sharing-user-pool',
      selfSignUpEnabled: true,
      signInAliases: {
        email: true,
        username: true,
      },
      autoVerify: {
        email: true,
      },
      standardAttributes: {
        email: {
          required: true,
          mutable: true,
        },
      },
      passwordPolicy: {
        minLength: 8,
        requireLowercase: true,
        requireUppercase: true,
        requireDigits: true,
        requireSymbols: false,
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      removalPolicy: cdk.RemovalPolicy.DESTROY, // For development - change for production
    });

    // Cognito User Pool Client
    this.userPoolClient = new cognito.UserPoolClient(this, 'UserPoolClient', {
      userPool: this.userPool,
      userPoolClientName: 'knowledge-sharing-web-client',
      authFlows: {
        userPassword: true,
        userSrp: true,
      },
      generateSecret: false, // For web applications
      preventUserExistenceErrors: true,
      refreshTokenValidity: cdk.Duration.days(30),
      accessTokenValidity: cdk.Duration.hours(1),
      idTokenValidity: cdk.Duration.hours(1),
    });

    // Output table names for reference
    new cdk.CfnOutput(this, 'UserTableName', {
      value: this.userTable.tableName,
      description: 'User table name',
    });

    new cdk.CfnOutput(this, 'PostTableName', {
      value: this.postTable.tableName,
      description: 'Post table name',
    });

    new cdk.CfnOutput(this, 'CommentTableName', {
      value: this.commentTable.tableName,
      description: 'Comment table name',
    });

    new cdk.CfnOutput(this, 'LikeTableName', {
      value: this.likeTable.tableName,
      description: 'Like table name',
    });

    new cdk.CfnOutput(this, 'UserPoolId', {
      value: this.userPool.userPoolId,
      description: 'Cognito User Pool ID',
    });

    new cdk.CfnOutput(this, 'UserPoolClientId', {
      value: this.userPoolClient.userPoolClientId,
      description: 'Cognito User Pool Client ID',
    });

    // API Gateway
    this.api = new apigateway.RestApi(this, 'KnowledgeSharingApi', {
      restApiName: 'Knowledge Sharing API',
      description: 'API for Knowledge Sharing Application',
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: [
          'Content-Type',
          'X-Amz-Date',
          'Authorization',
          'X-Api-Key',
          'X-Amz-Security-Token',
        ],
      },
      deployOptions: {
        stageName: 'prod',
        loggingLevel: apigateway.MethodLoggingLevel.INFO,
        dataTraceEnabled: true,
      },
    });

    // Cognito Authorizer
    this.authorizer = new apigateway.CognitoUserPoolsAuthorizer(
      this,
      'CognitoAuthorizer',
      {
        cognitoUserPools: [this.userPool],
        authorizerName: 'CognitoAuthorizer',
        identitySource: 'method.request.header.Authorization',
      }
    );

    // Lambda execution role with DynamoDB permissions
    const lambdaRole = new iam.Role(this, 'LambdaExecutionRole', {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName(
          'service-role/AWSLambdaBasicExecutionRole'
        ),
      ],
    });

    // S3 Bucket for images
    this.imageBucket = new s3.Bucket(this, 'ImageBucket', {
      bucketName: `knowledge-sharing-images-${this.account}`,
      cors: [
        {
          allowedMethods: [
            s3.HttpMethods.GET,
            s3.HttpMethods.PUT,
            s3.HttpMethods.POST,
          ],
          allowedOrigins: ['*'],
          allowedHeaders: ['*'],
        },
      ],
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      removalPolicy: cdk.RemovalPolicy.DESTROY, // For development - change for production
      autoDeleteObjects: true, // For development - change for production
    });

    // Grant DynamoDB permissions
    this.userTable.grantReadWriteData(lambdaRole);
    this.postTable.grantReadWriteData(lambdaRole);
    this.commentTable.grantReadWriteData(lambdaRole);
    this.likeTable.grantReadWriteData(lambdaRole);

    // Grant S3 permissions
    this.imageBucket.grantReadWrite(lambdaRole);

    // Environment variables for Lambda functions
    const lambdaEnvironment = {
      USER_TABLE_NAME: this.userTable.tableName,
      POST_TABLE_NAME: this.postTable.tableName,
      COMMENT_TABLE_NAME: this.commentTable.tableName,
      LIKE_TABLE_NAME: this.likeTable.tableName,
      USER_POOL_ID: this.userPool.userPoolId,
      IMAGE_BUCKET_NAME: this.imageBucket.bucketName,
    };

    // Health check Lambda (no auth required)
    const healthCheckLambda = new lambda.Function(this, 'HealthCheckFunction', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'health.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda')),
      role: lambdaRole,
      environment: lambdaEnvironment,
      timeout: cdk.Duration.seconds(30),
    });

    // Health check endpoint
    const healthResource = this.api.root.addResource('health');
    healthResource.addMethod(
      'GET',
      new apigateway.LambdaIntegration(healthCheckLambda)
    );

    // Image upload Lambda
    const imageUploadLambda = new lambda.Function(this, 'ImageUploadFunction', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'image-upload.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda')),
      role: lambdaRole,
      environment: lambdaEnvironment,
      timeout: cdk.Duration.seconds(30),
    });

    // API resources (will be populated in future tasks)
    const postsResource = this.api.root.addResource('posts');
    const commentsResource = this.api.root.addResource('comments');
    const imagesResource = this.api.root.addResource('images');

    // Image upload endpoint (requires authentication)
    const uploadResource = imagesResource.addResource('upload');
    uploadResource.addMethod(
      'POST',
      new apigateway.LambdaIntegration(imageUploadLambda),
      {
        authorizer: this.authorizer,
        authorizationType: apigateway.AuthorizationType.COGNITO,
      }
    );

    // Image URL generation endpoint (requires authentication)
    const urlResource = imagesResource.addResource('url');
    urlResource.addMethod(
      'GET',
      new apigateway.LambdaIntegration(imageUploadLambda),
      {
        authorizer: this.authorizer,
        authorizationType: apigateway.AuthorizationType.COGNITO,
      }
    );

    new cdk.CfnOutput(this, 'ApiUrl', {
      value: this.api.url,
      description: 'API Gateway URL',
    });

    new cdk.CfnOutput(this, 'ApiId', {
      value: this.api.restApiId,
      description: 'API Gateway ID',
    });

    new cdk.CfnOutput(this, 'ImageBucketName', {
      value: this.imageBucket.bucketName,
      description: 'S3 Image Bucket Name',
    });
  }
}
