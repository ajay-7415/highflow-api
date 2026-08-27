import swaggerJsdoc from 'swagger-jsdoc';
import { envConfig } from '../../config/env.config';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'HighFlow API - GoHighLevel + n8n Automation Engine',
      version: '1.0.0',
      description:
        'Enterprise middleware integrating GoHighLevel (GHL v2 API) with n8n Automation Workflows, featuring bi-directional webhook orchestration, lead qualification pipelines, CRM sync, exponential backoff retries, and Dead Letter Queue (DLQ) recovery.',
      contact: {
        name: 'HighFlow Engineering',
        url: 'https://github.com/Front-devs/highflow-api',
      },
    },
    servers: [
      {
        url: `http://localhost:${envConfig.PORT}${envConfig.API_PREFIX}`,
        description: 'Local Development Server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT access token generated from /auth/login or /auth/register',
        },
        apiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key',
          description: 'API Key for machine-to-machine & n8n webhook nodes',
        },
      },
    },
    security: [{ bearerAuth: [] }, { apiKeyAuth: [] }],
  },
  apis: ['./src/presentation/routes/*.ts', './src/presentation/docs/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
