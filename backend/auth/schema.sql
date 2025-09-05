-- Schéma pour la table users dans Supabase
-- Exécutez ce script dans l'éditeur SQL de Supabase

-- Création de la table users
CREATE TABLE IF NOT EXISTS public.users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'premium', 'admin')),
    is_active BOOLEAN DEFAULT true,
    total_analyses INTEGER DEFAULT 0,
    document_analyses_count INTEGER DEFAULT 0,
    salary_analyses_count INTEGER DEFAULT 0,
    coaching_sessions_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login TIMESTAMP WITH TIME ZONE,
    email_verified BOOLEAN DEFAULT false,
    verification_token VARCHAR(255),
    password_reset_token VARCHAR(255),
    password_reset_expires TIMESTAMP WITH TIME ZONE
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_users_username ON public.users(username);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON public.users(created_at);

-- Politique RLS (Row Level Security) - à activer selon vos besoins
-- ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Politiques RLS (décommentez si vous activez RLS)
/*
-- Les utilisateurs peuvent voir leur propre profil
CREATE POLICY "Users can view own profile" ON public.users
    FOR SELECT USING (auth.uid()::text = id::text);

-- Les utilisateurs peuvent modifier leur propre profil
CREATE POLICY "Users can update own profile" ON public.users
    FOR UPDATE USING (auth.uid()::text = id::text);

-- Les admins peuvent tout faire
CREATE POLICY "Admins have full access" ON public.users
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE id = auth.uid()::text AND role = 'admin'
        )
    );
*/

-- Insertion d'un utilisateur admin par défaut (optionnel)
-- Remplacez 'admin@example.com' et 'admin123' par vos valeurs
INSERT INTO public.users (username, email, password, first_name, last_name, role, email_verified)
VALUES (
    'admin',
    'admin@example.com',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4tbQZ8Kz6O', -- 'admin123' hashé
    'Admin',
    'User',
    'admin',
    true
) ON CONFLICT (email) DO NOTHING;

-- Fonction pour incrémenter les compteurs d'analyses
CREATE OR REPLACE FUNCTION increment_analysis_count(
    user_id UUID,
    analysis_type TEXT
) RETURNS BOOLEAN AS $$
BEGIN
    CASE analysis_type
        WHEN 'document' THEN
            UPDATE public.users 
            SET 
                document_analyses_count = document_analyses_count + 1,
                total_analyses = total_analyses + 1
            WHERE id = user_id;
        WHEN 'salary' THEN
            UPDATE public.users 
            SET 
                salary_analyses_count = salary_analyses_count + 1,
                total_analyses = total_analyses + 1
            WHERE id = user_id;
        WHEN 'coaching' THEN
            UPDATE public.users 
            SET 
                coaching_sessions_count = coaching_sessions_count + 1,
                total_analyses = total_analyses + 1
            WHERE id = user_id;
        ELSE
            RETURN FALSE;
    END CASE;
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql;
