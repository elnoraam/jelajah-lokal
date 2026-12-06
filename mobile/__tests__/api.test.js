import { ApiService, createCachedReader, request, resolveCoreUrl, searchPath } from '../src/ApiService';

afterEach(() => jest.restoreAllMocks());

test('pencarian mengikuti nama parameter dan encoding kontrak', () => {
  expect(searchPath({ q: 'Gua & hutan', category: 'nature', hidden: true, offset: 20 }))
    .toBe('/destinations?q=Gua%20%26%20hutan&category=nature&hidden=true&limit=20&offset=20');
});

test('form rencana mengirim JWT dan ID string sesuai kontrak', async () => {
  const body = { destination_id: '1', visit_date: '2026-12-13', note: 'Pagi' };
  const mock = jest.spyOn(global, 'fetch').mockResolvedValue({ ok: true, json: async () => ({ data: { id: '1' } }) });
  await expect(ApiService.addPlan('jwt-test', body)).resolves.toEqual({ data: { id: '1' } });
  expect(mock).toHaveBeenCalledWith(expect.stringMatching(/\/api\/plans$/), expect.objectContaining({
    method: 'POST', body: JSON.stringify(body), headers: expect.objectContaining({ Authorization: 'Bearer jwt-test' }),
  }));
});

test('permintaan gagal meneruskan pesan backend yang terstruktur', async () => {
  jest.spyOn(global, 'fetch').mockResolvedValue({ ok: false, status: 401, json: async () => ({ error: { message: 'Sesi habis' } }) });
  await expect(request('https://example.test/api', '/plans')).rejects.toMatchObject({ status: 401, message: 'Sesi habis' });
});

test('respons non-JSON dari gateway berubah menjadi pesan HTTP yang terkendali', async () => {
  jest.spyOn(global, 'fetch').mockResolvedValue({ ok: false, status: 530, json: async () => { throw new Error(); } });
  await expect(request('https://example.test/api', '/destinations')).rejects.toMatchObject({ status: 530 });
});

test('batas waktu membatalkan permintaan yang macet', async () => {
  jest.spyOn(global, 'fetch').mockImplementation((_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('AbortError')));
  }));
  await expect(request('https://example.test/api', '/destinations', { timeout: 5 })).rejects.toThrow('Waktu menunggu');
});

test('cache bertahan saat upstream gagal dan hasil ditandai basi', async () => {
  const saved = { data: [{ id: 'evt_1' }], meta: { source: 'mock', stale: false } };
  const load = jest.fn().mockResolvedValueOnce(saved).mockRejectedValueOnce(new Error('mati'));
  const read = createCachedReader(load);
  await expect(read('1')).resolves.toEqual(saved);
  await expect(read('1')).resolves.toEqual(saved);
  expect(load).toHaveBeenCalledTimes(1);
  await expect(read('1', true)).resolves.toEqual({ ...saved, meta: { source: 'mock', stale: true } });
  expect(load).toHaveBeenCalledTimes(2);
});

describe('alamat API demo', () => {
  test('browser memakai alamat relatif untuk proxy Metro', () => {
    expect(resolveCoreUrl('/api', 'web', null, true)).toBe('/api');
  });

  test.each([
    ['192.168.1.7:8081', 'http://192.168.1.7:8081/api'],
    ['exp://192.168.1.7:8081', 'http://192.168.1.7:8081/api'],
    ['https://dev.example.test', 'https://dev.example.test/api'],
  ])('Expo Go %s memakai origin Metro', (hostUri, expected) => {
    expect(resolveCoreUrl('/api', 'ios', hostUri, true)).toBe(expected);
  });

  test('build rilis menerima URL publik yang lengkap', () => {
    expect(resolveCoreUrl('https://jelajah.test/api/', 'android', null, false)).toBe('https://jelajah.test/api');
    expect(() => resolveCoreUrl('/api', 'android', null, false)).toThrow('URL API publik');
  });

  test('HP tidak diarahkan ke loopback laptop', () => {
    expect(() => resolveCoreUrl('/api', 'ios', 'localhost:8081', true)).toThrow('mode LAN');
  });
});
