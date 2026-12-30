import { AnimalProfile } from '@/components/animal-profile';
export const metadata = { title: 'Animal profile' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AnimalProfile id={id} />;
}
