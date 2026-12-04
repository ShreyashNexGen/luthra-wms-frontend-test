import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class ImageToBase64Service {
  constructor(private http: HttpClient) {}

  async getImageAsBase64(url: string): Promise<string> {
    try {
      // Fetch the image as blob
      const response = await this.http
        .get(url, { responseType: 'blob' })
        .toPromise();
      if (!response) {
        throw new Error('Failed to fetch the image.');
      }
      // Read the blob as a data URL
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          // Resolve with the base64 data URL
          resolve(reader.result as string);
        };
        reader.onerror = () => {
          reject('Error reading the image.');
        };
        reader.readAsDataURL(response);
      });
    } catch (error) {
      console.error('Error fetching or converting the image:', error);
      throw error;
    }
  }
}
