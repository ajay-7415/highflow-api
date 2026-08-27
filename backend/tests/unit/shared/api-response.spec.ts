import { Response } from 'express';
import { ApiResponse } from '../../../src/shared/utils/api-response';

describe('ApiResponse Utility', () => {
  let mockResponse: Partial<Response>;

  beforeEach(() => {
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      send: jest.fn().mockReturnThis(),
    };
  });

  it('should format standard success response', () => {
    const data = { id: '123', name: 'Test' };
    ApiResponse.success(mockResponse as Response, data, 'Success');

    expect(mockResponse.status).toHaveBeenCalledWith(200);
    expect(mockResponse.json).toHaveBeenCalledWith({
      success: true,
      data,
      message: 'Success',
      errors: [],
    });
  });

  it('should format created response with 201', () => {
    const data = { id: 'new_item' };
    ApiResponse.created(mockResponse as Response, data);

    expect(mockResponse.status).toHaveBeenCalledWith(201);
    expect(mockResponse.json).toHaveBeenCalledWith({
      success: true,
      data,
      message: 'Resource created successfully',
      errors: [],
    });
  });

  it('should format error response with status code', () => {
    const errors = [{ field: 'apiKey', message: 'Required' }];
    ApiResponse.error(mockResponse as Response, 'Invalid input', 400, errors);

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockResponse.json).toHaveBeenCalledWith({
      success: false,
      data: null,
      message: 'Invalid input',
      errors,
    });
  });

  it('should return 204 no content', () => {
    ApiResponse.noContent(mockResponse as Response);
    expect(mockResponse.status).toHaveBeenCalledWith(204);
    expect(mockResponse.send).toHaveBeenCalled();
  });
});
