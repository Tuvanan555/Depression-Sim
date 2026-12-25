-- แอดมินเพิ่ม/หักเหรียญ Hope Coins ให้ผู้ใช้ (รันใน Supabase SQL Editor)
CREATE OR REPLACE FUNCTION admin_add_coins(p_user UUID, p_amount INT)
RETURNS INT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_new INT;
BEGIN
  IF NOT is_admin() THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  IF p_amount = 0 OR abs(p_amount) > 100000 THEN RAISE EXCEPTION 'invalid_amount'; END IF;
  UPDATE users_profile SET hope_coins = GREATEST(0, COALESCE(hope_coins,0) + p_amount)
   WHERE id = p_user RETURNING hope_coins INTO v_new;
  IF NOT FOUND THEN RAISE EXCEPTION 'user_not_found'; END IF;
  RETURN v_new;
END;
$$;
REVOKE ALL ON FUNCTION admin_add_coins(UUID, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_add_coins(UUID, INT) TO authenticated;
