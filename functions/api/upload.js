// Cloudflare Pages Functions
// /api/upload 엔드포인트

// POST: 파일 업로드
export async function onRequestPost(context) {
  if (context.env.R2_MEDIA_READ_ONLY === 'true') {
    return new Response(JSON.stringify({ error: '미리보기 환경에서는 파일을 업로드할 수 없습니다.' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const formData = await context.request.formData();
    const file = formData.get('file');
    
    if (!file || !(file instanceof File)) {
      return new Response(JSON.stringify({ error: '파일이 없습니다.' }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }
    
    // 파일 크기 제한 (50MB)
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      return new Response(JSON.stringify({ error: '파일 크기는 50MB를 초과할 수 없습니다.' }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }
    
    // 파일 형식 검증
    const allowedMimes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'video/mp4',
      'video/webm',
      'video/quicktime',
    ];
    
    if (!allowedMimes.includes(file.type)) {
      return new Response(JSON.stringify({ error: '지원하지 않는 파일 형식입니다.' }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }
    
    const r2 = context.env.UPLOADS_R2;
    
    if (!r2) {
      return new Response(JSON.stringify({ 
        error: 'R2가 설정되지 않았습니다.',
        message: 'Cloudflare Dashboard에서 R2를 설정해주세요.',
        instruction: '1. R2 버킷 확인 (sdm-ape-lab-uploads)\n2. Pages → Settings → Functions → R2 Bucket Bindings에 UPLOADS_R2 추가'
      }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }
    
    // 파일명 생성 (타임스탬프 + 원본 파일명)
    const timestamp = Date.now();
    const filename = `${timestamp}-${file.name}`;
    
    // R2에 업로드
    await r2.put(filename, file, {
      httpMetadata: {
        contentType: file.type,
      },
    });
    
    const fileUrl = `/api/media/${encodeURIComponent(filename)}`;
    
    return new Response(JSON.stringify({
      success: true,
      url: fileUrl,
      filename: filename,
      originalName: file.name,
      size: file.size,
      mimetype: file.type
    }), {
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ 
      error: '업로드 중 오류가 발생했습니다.',
      details: error.message
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }
}
