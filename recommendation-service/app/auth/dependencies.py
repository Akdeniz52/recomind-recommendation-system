from fastapi import Header, HTTPException, status
from typing import Optional
#dependicies
def get_current_user_id(x_user_id: Optional[str] = Header(None, alias="X-User-ID")):
    """
    Django backend'den gelen X-User-ID header'ından user_id'yi alır.
    
    Args:
        x_user_id: HTTP Header'dan gelen user_id (string olarak)
    
    Returns:
        int: Kullanıcı ID'si
    
    Raises:
        HTTPException: Header yoksa veya geçersizse
    """
    print(f"[DEBUG] get_current_user_id - Header'dan gelen x_user_id: {x_user_id}, type: {type(x_user_id)}")
    
    if x_user_id is None:
        print(f"[ERROR] X-User-ID header bulunamadı")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="X-User-ID header gerekli"
        )
    
    try:
        user_id = int(x_user_id)
        if user_id <= 0:
            raise ValueError("User ID pozitif bir sayı olmalıdır")
        print(f"[DEBUG] get_current_user_id - Dönüştürülen user_id: {user_id}, type: {type(user_id)}")
        return user_id
    except (ValueError, TypeError) as e:
        print(f"[ERROR] user_id dönüştürme hatası: {type(e).__name__}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Geçersiz user_id formatı. user_id pozitif bir tam sayı olmalıdır."
        )